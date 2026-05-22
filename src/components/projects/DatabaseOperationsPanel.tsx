"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState, memo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArchiveRestore,
  ChevronDown,
  KeyRound,
  LoaderCircle,
  Rocket,
  Save,
  ServerCog,
} from "lucide-react";
import {
  cloneDatabaseDeploymentFromBackup,

  rotateDatabaseDeploymentPassword,
  updateDatabaseDeployment,
  upgradeDatabaseDeploymentVersion,
} from "@/lib/database-deployment-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { loadDatabaseBackupSettings } from "@/store/slices/database-backups-slice";
import {
  getDatabaseSupportedUpgradeTargets,
  getDatabaseSupportedVersions,
  getDatabaseVersionScopeSummary,
} from "@/lib/database-engine-catalog";
import { normalizeDatabaseDeploymentQuotaErrorMessage } from "@/lib/database-deployment-error-message";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  DatabaseDeploymentRecord,
  DatabaseDeploymentSizeProfile,
} from "@/types/database-deployment";

type DatabaseOperationsPanelProps = {
  deployment: DatabaseDeploymentRecord | null;
  onRefresh?: (options?: { refreshCredentials?: boolean }) => Promise<void> | void;
};

type OperationSectionId = "edit" | "upgrade" | "password" | "clone";

type ThemedSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

const SIZE_PROFILE_OPTIONS: ThemedSelectOption[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

function inferSizeProfileFromStorage(storageSize: string): DatabaseDeploymentSizeProfile {
  const normalized = (storageSize || "").trim().toLowerCase();
  if (normalized === "1gi" || normalized === "2gi") {
    return "small";
  }
  if (normalized === "5gi" || normalized === "8gi") {
    return "medium";
  }
  return "large";
}

function fieldStyle() {
  return {
    ...typography.bodySm,
    width: "100%",
    minHeight: 38,
    padding: "0 10px",
    borderRadius: borderRadius.md,
    border: "1px solid var(--dashboard-border)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 100%)",
    color: "var(--dashboard-text)",
    outline: "none",
    appearance: "none",
  } as const;

}

function ThemedSelect({
  value,
  onChange,
  options,
  disabled = false,
  placeholder = "Select",
}: {
  value: string;
  onChange: (value: string) => void;
  options: ThemedSelectOption[];
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selectedOption = options.find((option) => option.value === value);
  const hasSelectableOptions = options.some((option) => !option.disabled);

  return (
    <div
      ref={rootRef}
      style={{ position: "relative", width: "100%" }}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (!rootRef.current || !nextTarget || !rootRef.current.contains(nextTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled || !hasSelectableOptions}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex items-center justify-between gap-2 text-left"
        style={{
          ...fieldStyle(),
          cursor: disabled || !hasSelectableOptions ? "not-allowed" : "pointer",
          opacity: disabled || !hasSelectableOptions ? 0.62 : 1,
          color:
            disabled || !hasSelectableOptions
              ? "var(--dashboard-muted)"
              : "var(--dashboard-text)",
        }}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {selectedOption?.label || placeholder}
        </span>
        <ChevronDown
          size={15}
          color="var(--dashboard-muted)"
          style={{
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 140ms ease",
          }}
        />
      </button>

      {open && !disabled && hasSelectableOptions ? (
        <div
          role="listbox"
          tabIndex={-1}
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            zIndex: 120,
            maxHeight: 280,
            overflowY: "auto",
            padding: 6,
            borderRadius: borderRadius.md,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 18px 42px var(--dashboard-shadow)",
          }}
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={`${option.value}-${option.label}`}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={option.disabled}
                onClick={() => {
                  if (option.disabled) {
                    return;
                  }
                  onChange(option.value);
                  setOpen(false);
                }}
                className="w-full text-left"
                style={{
                  ...typography.bodySm,
                  minHeight: 34,
                  padding: "7px 9px",
                  border: "none",
                  borderRadius: borderRadius.sm,
                  background: selected
                    ? "color-mix(in srgb, var(--dashboard-accent) 18%, transparent)"
                    : "transparent",
                  color: option.disabled
                    ? "var(--dashboard-muted)"
                    : "var(--dashboard-text)",
                  cursor: option.disabled ? "not-allowed" : "pointer",
                  opacity: option.disabled ? 0.55 : 1,
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function fieldLabelStyle() {
  return {
    ...typography.caption,
    color: "var(--dashboard-muted)",
    textTransform: "uppercase" as const,
    letterSpacing: "0.08em",
  };
}

function primaryButtonStyle(disabled: boolean) {
  return {
    ...typography.bodySm,
    fontSize: 13,
    minHeight: 38,
    padding: "0 14px",
    borderRadius: borderRadius.md,
    border: disabled
      ? "1px solid color-mix(in srgb, var(--dashboard-border) 86%, white 14%)"
      : "1px solid color-mix(in srgb, var(--dashboard-accent) 78%, white 22%)",
    background: disabled
      ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 100%)"
      : "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
    color: disabled ? "var(--dashboard-muted)" : "#fff7ed",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.6 : 1,
    boxShadow: disabled
      ? "none"
      : "0 8px 18px color-mix(in srgb, var(--dashboard-accent) 18%, transparent)",
  } as const;
}


const sectionShellStyle = {
  borderRadius: borderRadius.xl,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
} as const;

function OperationSection({
  icon,
  title,
  description,
  open,
  onToggle,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section style={sectionShellStyle}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 text-left"
        style={{
          padding: "14px 16px",
          border: "none",
          background: "transparent",
          cursor: "pointer",
        }}

      >
        <div className="flex items-start gap-3">
            <div
              className="inline-flex items-center justify-center"
              style={{
                width: 32,
                height: 32,
                borderRadius: borderRadius.md,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                flexShrink: 0,
              }}
            >
              {icon}
            </div>

          <div className="grid gap-1">
            <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              {title}
            </span>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {description}
            </span>
          </div>
        </div>
        <ChevronDown
          size={16}
          color="var(--dashboard-muted)"
          style={{
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 160ms ease",
          }}
        />
      </button>
      {open ? (
        <div
          className="grid gap-3"
          style={{
            padding: "20px 20px 20px",
            borderTop: "1px solid var(--dashboard-border)",
          }}
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}



export const DatabaseOperationsPanel = memo(function DatabaseOperationsPanel({
  deployment,
  onRefresh,
}: DatabaseOperationsPanelProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const errorToastIdRef = useRef<string | number | null>(null);
  const messageToastIdRef = useRef<string | number | null>(null);
  const [sizeProfile, setSizeProfile] = useState<DatabaseDeploymentSizeProfile>("small");
  const [networkPolicyEnabled, setNetworkPolicyEnabled] = useState(true);
  const [versionDraft, setVersionDraft] = useState("");
  const [passwordDraft, setPasswordDraft] = useState("");
  const [rotatedPassword, setRotatedPassword] = useState<string | null>(null);
  const [cloneProjectName, setCloneProjectName] = useState("");
  const [cloneDatabaseName, setCloneDatabaseName] = useState("");
  const [cloneUsername, setCloneUsername] = useState("");
  const [clonePassword, setClonePassword] = useState("");
  const [cloneVersion, setCloneVersion] = useState("");
  const [cloneSizeProfile, setCloneSizeProfile] =
    useState<DatabaseDeploymentSizeProfile>("small");
  const [cloneRunId, setCloneRunId] = useState("");
  const backupSettings = useAppSelector(state => state.databaseBackups.settingsByDeploymentId[deployment?.id || ""] || null);
  const loadingBackups = useAppSelector(state => state.databaseBackups.loadingById[deployment?.id || ""] || false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<OperationSectionId | null>("edit");
  const supportedVersions = useMemo(
    () => getDatabaseSupportedVersions(deployment?.engine),
    [deployment?.engine],
  );
  const upgradeableVersions = useMemo(
    () =>
      getDatabaseSupportedUpgradeTargets(
        deployment?.engine,
        deployment?.version,
      ),
    [deployment?.engine, deployment?.version],
  );
  const versionScopeSummary = useMemo(
    () => getDatabaseVersionScopeSummary(deployment?.engine),
    [deployment?.engine],
  );

  const isChanged = useMemo(() => {
    if (!deployment) return false;
    const inferredSize = inferSizeProfileFromStorage(deployment.storageSize);
    return (
      sizeProfile !== inferredSize ||
      networkPolicyEnabled !== Boolean(deployment.networkPolicyEnabled)
    );
  }, [deployment, sizeProfile, networkPolicyEnabled]);

  const deploymentId = deployment?.id;
  const lastStatusRef = useRef<string | null>(null);
  const initializedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!deploymentId || !deployment) {
      return;
    }

    const currentStatus = (deployment.status || "").trim().toUpperCase();
    const isNewDeployment = initializedIdRef.current !== deploymentId;
    const justFinishedUpdating = lastStatusRef.current === "UPDATING" && currentStatus === "DEPLOYED";

    // Only sync from props if it's a new deployment or an update just finished
    if (isNewDeployment || justFinishedUpdating) {
      window.setTimeout(() => {
        const inferredSize = inferSizeProfileFromStorage(deployment.storageSize);
        setSizeProfile(inferredSize);
        setNetworkPolicyEnabled(Boolean(deployment.networkPolicyEnabled));
        setVersionDraft(
          getDatabaseSupportedUpgradeTargets(
            deployment.engine,
            deployment.version,
          )[0] ?? "",
        );
        setCloneProjectName(`${deployment.projectName}-clone`);
        setCloneDatabaseName(deployment.databaseName || "");
        setCloneUsername(deployment.username || "");
        setCloneVersion("");
        setCloneSizeProfile(inferredSize);
        setRotatedPassword(null);
      }, 0);
      
      initializedIdRef.current = deploymentId;
    }
    
    lastStatusRef.current = currentStatus;
  }, [deploymentId, deployment]);

  useEffect(() => {
    const activeDeploymentId = deployment?.id;
    if (!activeDeploymentId) {
      return;
    }

    const isCloneSectionOpen = openSection === "clone";
    
    if (isCloneSectionOpen) {
      void dispatch(loadDatabaseBackupSettings(activeDeploymentId, { silent: true }));
    }
  }, [deployment?.id, openSection, dispatch]);

  useEffect(() => {
    return () => {
      if (errorToastIdRef.current !== null) {
        toast.dismiss(errorToastIdRef.current);
        errorToastIdRef.current = null;
      }
      if (messageToastIdRef.current !== null) {
        toast.dismiss(messageToastIdRef.current);
        messageToastIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!error) {
      return;
    }

    if (errorToastIdRef.current !== null) {
      toast.dismiss(errorToastIdRef.current);
      errorToastIdRef.current = null;
    }

    toast.error(error, {
      id: "action-failed",
      duration: 4600,
    });

  }, [error]);

  useEffect(() => {
    if (!message) {
      return;
    }

    if (messageToastIdRef.current !== null) {
      toast.dismiss(messageToastIdRef.current);
      messageToastIdRef.current = null;
    }

    toast.success(message, {
      duration: 3200,
    });

  }, [message]);

  const operationsDisabled = !deployment?.id;
  const recentBackups = useMemo(() => {
    return backupSettings?.recentBackups.filter(
      (run) =>
        (run.status || "").trim().toUpperCase() === "SUCCEEDED" &&
        Boolean(run.filePath),
    ) ?? [];
  }, [backupSettings]);

  const activeCloneBackups = useMemo(() => recentBackups, [recentBackups]);

  useEffect(() => {
    if (activeCloneBackups.length > 0 && !cloneRunId) {
      queueMicrotask(() => setCloneRunId(activeCloneBackups[0].id));
    }
  }, [activeCloneBackups, cloneRunId]);
  const currentSizeLabel =
    sizeProfile.charAt(0).toUpperCase() + sizeProfile.slice(1);

  function resolveOperationErrorMessage(
    rawMessage: string | null | undefined,
    fallbackMessage: string,
  ) {
    return (
      normalizeDatabaseDeploymentQuotaErrorMessage(rawMessage) ||
      rawMessage ||
      fallbackMessage
    );
  }

  async function refresh(options?: { refreshCredentials?: boolean }) {
    if (onRefresh) {
      await onRefresh(options);
    }
  }

  async function handleEditSave() {
    if (!deployment?.id) {
      return;
    }

    setSavingEdit(true);
    setError(null);
    setMessage(null);

    const result = await updateDatabaseDeployment(deployment.id, {
      sizeProfile,
      networkPolicyEnabled,
    });

    setSavingEdit(false);

    if (!result.ok || !result.data) {
      setError(
        resolveOperationErrorMessage(
          result.message,
          "Could not update this deployment.",
        ),
      );
      return;
    }

    setMessage("Update started.");
    await refresh();
  }

  async function handleUpgrade() {
    if (!deployment?.id || !versionDraft.trim()) {
      return;
    }

    setUpgrading(true);
    setError(null);
    setMessage(null);

    const result = await upgradeDatabaseDeploymentVersion(deployment.id, {
      version: versionDraft.trim(),
    });

    setUpgrading(false);

    if (!result.ok || !result.data) {
      setError(
        resolveOperationErrorMessage(
          result.message,
          "Could not start the version upgrade.",
        ),
      );
      return;
    }

    setMessage("Version upgrade started.");
    await refresh();
  }

  async function handleRotatePassword() {
    if (!deployment?.id) {
      return;
    }

    setRotating(true);
    setError(null);
    setMessage(null);
    setRotatedPassword(null);

    const result = await rotateDatabaseDeploymentPassword(deployment.id, {
      password: passwordDraft.trim() || undefined,
    });

    setRotating(false);

    if (!result.ok || !result.data) {
      setError(
        resolveOperationErrorMessage(
          result.message,
          "Could not rotate the password.",
        ),
      );
      return;
    }

    setRotatedPassword(result.data.password);
    setPasswordDraft("");
    setMessage(result.data.message || "Password rotated.");
    await refresh({ refreshCredentials: true });
  }

  async function handleCloneFromBackup() {
    if (!deployment?.id || !cloneRunId || !cloneProjectName.trim()) {
      return;
    }

    setCloning(true);
    setError(null);
    setMessage(null);

    const result = await cloneDatabaseDeploymentFromBackup({
      sourceDeploymentId: deployment.id,
      backupRunId: cloneRunId,
      projectName: cloneProjectName.trim(),
      databaseName: cloneDatabaseName.trim() || undefined,
      username: cloneUsername.trim() || undefined,
      password: clonePassword.trim() || undefined,
      version: cloneVersion.trim() || undefined,
      sizeProfile: cloneSizeProfile,
      networkPolicyEnabled,
    });

    setCloning(false);

    if (!result.ok || !result.data) {
      setError(
        resolveOperationErrorMessage(
          result.message,
          "Could not start the database clone.",
        ),
      );
      return;
    }

    setMessage("Clone deployment started.");
    router.push(
      `/project/new/deploy?architecture=database&deploymentId=${encodeURIComponent(result.data.id)}&action=clone`,
    );
  }

  return (
    <div
      className="grid gap-6"
      style={{
        height: "100%",
        alignContent: "start",
      }}
    >
      <div className="grid gap-3">
        <div
          className="flex gap-5 flex-wrap"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          <div className="flex items-center gap-2">
            <span style={fieldLabelStyle()}>Current size</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {currentSizeLabel}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span style={fieldLabelStyle()}>Current version</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {deployment?.version || "Unknown"}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span style={fieldLabelStyle()}>Network policy</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {networkPolicyEnabled ? "Enabled" : "Disabled"}
            </strong>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        <OperationSection
          icon={<ServerCog size={16} color="var(--dashboard-text)" />}
          title="Edit deployment"
          description="Adjust the deployment profile and traffic policy."
          open={openSection === "edit"}
          onToggle={() =>
            setOpenSection((current) => (current === "edit" ? null : "edit"))
          }
        >
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
          >
            <div className="grid gap-1.5">
              <label style={fieldLabelStyle()}>Size profile</label>
              <ThemedSelect
                value={sizeProfile}
                onChange={(nextValue) =>
                  setSizeProfile(nextValue as DatabaseDeploymentSizeProfile)
                }
                disabled={operationsDisabled || savingEdit}
                options={SIZE_PROFILE_OPTIONS}
              />
            </div>
            <label
              className="inline-flex items-center gap-3"
              style={{
                ...fieldStyle(),
                alignSelf: "end",
                cursor: operationsDisabled || savingEdit ? "not-allowed" : "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={networkPolicyEnabled}
                onChange={(event) => setNetworkPolicyEnabled(event.target.checked)}
                disabled={operationsDisabled || savingEdit}
              />
              NetworkPolicy
            </label>
            <button
              type="button"
              onClick={() => void handleEditSave()}
              disabled={operationsDisabled || savingEdit || !isChanged}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...primaryButtonStyle(operationsDisabled || savingEdit || !isChanged),
                alignSelf: "end",
              }}
            >
              {savingEdit ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              {savingEdit ? "Saving..." : "Save changes"}
            </button>
          </div>
        </OperationSection>

        <OperationSection
          icon={<Rocket size={16} color="var(--dashboard-text)" />}
          title="Version upgrade"
          description="Upgrade only to supported newer versions for this engine."
          open={openSection === "upgrade"}
          onToggle={() =>
            setOpenSection((current) => (current === "upgrade" ? null : "upgrade"))
          }
        >
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
          >
            <div className="grid gap-1.5">
              <label style={fieldLabelStyle()}>Target version</label>
              <ThemedSelect
                value={versionDraft}
                onChange={setVersionDraft}
                disabled={operationsDisabled || upgrading || upgradeableVersions.length === 0}
                options={
                  upgradeableVersions.length === 0
                    ? [{ value: "", label: "Already on the latest supported version", disabled: true }]
                    : upgradeableVersions.map((version) => ({
                        value: version,
                        label: version,
                      }))
                }
              />
            </div>
            <button
              type="button"
              onClick={() => void handleUpgrade()}
              disabled={operationsDisabled || upgrading || !versionDraft.trim()}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...primaryButtonStyle(
                  operationsDisabled || upgrading || !versionDraft.trim(),
                ),
                alignSelf: "end",
              }}
            >
              {upgrading ? <LoaderCircle size={14} className="animate-spin" /> : <Rocket size={14} />}
              {upgrading ? "Upgrading..." : "Upgrade"}
            </button>
          </div>
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
            }}
          >
            {upgradeableVersions.length > 0
              ? `Current version ${deployment?.version}. Only supported newer versions in the allowed scope are available here.`
              : `Current version ${deployment?.version || "unknown"}. Downgrades and PostgreSQL major upgrades are blocked.`}
            {versionScopeSummary ? ` ${versionScopeSummary}` : ""}
          </span>
        </OperationSection>

        <OperationSection
          icon={<KeyRound size={16} color="var(--dashboard-text)" />}
          title="Password rotation"
          description="Rotate the application password and sync the deployment secret."
          open={openSection === "password"}
          onToggle={() =>
            setOpenSection((current) => (current === "password" ? null : "password"))
          }
        >
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
          >
            <div className="grid gap-1.5">
              <label style={fieldLabelStyle()}>New password</label>
              <input
                value={passwordDraft}
                onChange={(event) => setPasswordDraft(event.target.value)}
                placeholder="Leave empty to auto-generate"
                style={fieldStyle()}
                disabled={operationsDisabled || rotating}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleRotatePassword()}
              disabled={operationsDisabled || rotating}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{ ...primaryButtonStyle(operationsDisabled || rotating), alignSelf: "end" }}
            >
              {rotating ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <KeyRound size={14} />
              )}
              {rotating ? "Rotating..." : "Rotate password"}
            </button>
          </div>
          {rotatedPassword ? (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
              }}
            >
              <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                New password
              </span>
              <div
                style={{
                  ...typography.bodySm,
                  marginTop: 4,
                  color: "var(--dashboard-text)",
                  fontFamily:
                    'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                }}
              >
                {rotatedPassword}
              </div>
            </div>
          ) : null}
        </OperationSection>

        <OperationSection
          icon={<ArchiveRestore size={16} color="var(--dashboard-text)" />}
          title="Clone from backup"
          description="Create a new single database deployment from a completed backup run."
          open={openSection === "clone"}
          onToggle={() =>
            setOpenSection((current) => (current === "clone" ? null : "clone"))
          }
        >
          <div className="grid gap-3.5">
            <div className="grid gap-1.5">
              <label style={fieldLabelStyle()}>Source backup</label>
              <ThemedSelect
                value={cloneRunId}
                onChange={setCloneRunId}
                disabled={
                  operationsDisabled ||
                  cloning ||
                  loadingBackups ||
                  activeCloneBackups.length === 0
                }
                options={
                  loadingBackups
                    ? [{ value: "", label: "Loading backups...", disabled: true }]
                    : activeCloneBackups.length === 0
                      ? [{ value: "", label: "No completed backups", disabled: true }]
                      : activeCloneBackups.map((run) => ({
                          value: run.id,
                          label: `${run.triggerType === "SCHEDULED" ? "Scheduled" : "Manual"} - ${new Date(run.startedAt || run.completedAt || "").toLocaleString()}`,
                        }))
                }
              />
            </div>
            <div className="grid gap-1.5">
              <span style={fieldLabelStyle()}>Target identity</span>
              <div
                className="grid gap-2"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                }}
              >
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>New project name</label>
                  <input
                    value={cloneProjectName}
                    onChange={(event) => setCloneProjectName(event.target.value)}
                    placeholder="New project name"
                    style={fieldStyle()}
                    disabled={operationsDisabled || cloning}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Database name</label>
                  <input
                    value={cloneDatabaseName}
                    onChange={(event) => setCloneDatabaseName(event.target.value)}
                    placeholder="Database name"
                    style={fieldStyle()}
                    disabled={operationsDisabled || cloning}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Username</label>
                  <input
                    value={cloneUsername}
                    onChange={(event) => setCloneUsername(event.target.value)}
                    placeholder="Username"
                    style={fieldStyle()}
                    disabled={operationsDisabled || cloning}
                  />
                </div>
              </div>
            </div>
            <div className="grid gap-1.5">
              <span style={fieldLabelStyle()}>Deployment options</span>
              <div
                className="grid gap-2"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                }}
              >
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Version</label>
                  <ThemedSelect
                    value={cloneVersion}
                    onChange={setCloneVersion}
                    disabled={operationsDisabled || cloning}
                    options={[
                      {
                        value: "",
                        label: `Use source version${deployment?.version ? ` (${deployment.version})` : ""}`,
                      },
                      ...supportedVersions.map((version) => ({
                        value: version,
                        label: version,
                      })),
                    ]}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Size profile</label>
                  <ThemedSelect
                    value={cloneSizeProfile}
                    onChange={(nextValue) =>
                      setCloneSizeProfile(nextValue as DatabaseDeploymentSizeProfile)
                    }
                    disabled={operationsDisabled || cloning}
                    options={SIZE_PROFILE_OPTIONS}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Password override</label>
                  <input
                    value={clonePassword}
                    onChange={(event) => setClonePassword(event.target.value)}
                    placeholder="Optional password override"
                    style={fieldStyle()}
                    disabled={operationsDisabled || cloning}
                  />
                </div>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleCloneFromBackup()}
            disabled={
              operationsDisabled ||
              cloning ||
              !cloneRunId ||
              !cloneProjectName.trim()
            }
            className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
            style={primaryButtonStyle(
              operationsDisabled || cloning || !cloneRunId || !cloneProjectName.trim(),
            )}
          >
            {cloning ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <ArchiveRestore size={14} />
            )}
            {cloning ? "Cloning..." : "Clone from backup"}
          </button>
        </OperationSection>
      </div>

    </div>
  );
});
