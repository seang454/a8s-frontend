"use client";

import { memo, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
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
  cloneClusterDeploymentFromBackup,
  fetchClusterDeployments,
  updateClusterDeployment,
  upgradeClusterDeploymentVersion,
} from "@/lib/cluster-deployment-client";
import { fetchClusterConsoleCredentials } from "@/lib/cluster-console-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { loadClusterDeployment } from "@/store/slices/cluster-deployments-slice";
import { loadDatabaseBackupSettings } from "@/store/slices/database-backups-slice";
import {
  getDatabaseSupportedUpgradeTargets,
  getDatabaseSupportedVersions,
  getDatabaseVersionScopeSummary,
} from "@/lib/database-engine-catalog";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  ClusterConfigRecord,
  DatabaseDeploymentSizeProfile,
  DatabaseEngineId,
} from "@/types/cluster-deployment";

type ClusterOperationsPanelProps = {
  cluster: ClusterConfigRecord | null;
  onRefresh?: () => Promise<void> | void;
};

type ClusterOperationSectionId = "edit" | "upgrade" | "password" | "clone";

type ThemedSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type CloneResultWithPossibleIds = {
  clusterId?: string | null;
  id?: string | null;
  name?: string | null;
  releaseName?: string | null;
};

const SIZE_PROFILE_OPTIONS: ThemedSelectOption[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

const CLUSTER_PASSWORD_SECRET_KEYS: Partial<Record<DatabaseEngineId, string>> = {
  postgresql: "pgPassword",
  mongodb: "mongoPassword",
  mysql: "mysqlPassword",
  redis: "redisPassword",
  cassandra: "cassandraPassword",
};

function normalizeClusterEngine(engine?: string | null): DatabaseEngineId | null {
  const normalized = engine?.trim().toLowerCase();
  if (
    normalized === "postgresql" ||
    normalized === "mongodb" ||
    normalized === "mysql" ||
    normalized === "redis" ||
    normalized === "cassandra" ||
    normalized === "oracle" ||
    normalized === "sqlserver"
  ) {
    return normalized;
  }
  return null;
}

function inferClusterSizeProfileFromStorage(storageSize?: string): DatabaseDeploymentSizeProfile {
  const normalized = (storageSize || "").trim().toLowerCase();
  if (normalized === "3gi" || normalized === "4gi" || normalized === "5gi") {
    return "small";
  }
  if (normalized === "8gi" || normalized === "10gi") {
    return "medium";
  }
  return "large";
}

function formatSizeProfile(sizeProfile: DatabaseDeploymentSizeProfile) {
  return sizeProfile.charAt(0).toUpperCase() + sizeProfile.slice(1);
}

function formatEngineLabel(engine?: DatabaseEngineId) {
  if (!engine) {
    return "Unknown";
  }

  if (engine === "postgresql") {
    return "PostgreSQL";
  }

  return engine.charAt(0).toUpperCase() + engine.slice(1);
}

function createPassword() {
  const characters =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = new Uint8Array(22);

  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  return Array.from(bytes, (byte) => characters[byte % characters.length]).join("");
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

function readonlyFieldStyle() {
  return {
    ...fieldStyle(),
    color: "var(--dashboard-text)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
    cursor: "default",
  } as const;
}

function fieldLabelStyle() {
  return {
    ...typography.caption,
    color: "var(--dashboard-muted)",
    textTransform: "uppercase" as const,
    letterSpacing: "0.08em",
  };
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

function primaryButtonStyle(disabled: boolean) {
  return {
    ...typography.bodySm,
    fontSize: 16,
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

function normalizeOptionalId(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : "";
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

export const ClusterOperationsPanel = memo(function ClusterOperationsPanel({
  cluster,
  onRefresh,
}: ClusterOperationsPanelProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [sizeProfile, setSizeProfile] = useState<DatabaseDeploymentSizeProfile>("small");
  const [instanceCount, setInstanceCount] = useState(1);
  const [storageSize, setStorageSize] = useState("");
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
  const [sourceCloneUsername, setSourceCloneUsername] = useState("");
  const [sourceCloneDatabaseName, setSourceCloneDatabaseName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [openSection, setOpenSection] = useState<ClusterOperationSectionId | null>("edit");
  const initializedClusterIdRef = useRef<string | null>(null);

  const clusterId = cluster?.clusterId ?? null;
  const namespace = cluster?.namespace?.trim() || "default";
  const backupSettings = useAppSelector((state) =>
    clusterId ? state.databaseBackups.settingsByDeploymentId[clusterId] ?? null : null,
  );
  const loadingBackups = useAppSelector((state) =>
    clusterId ? Boolean(state.databaseBackups.loadingById[clusterId]) : false,
  );
  const normalizedEngine = normalizeClusterEngine(cluster?.engine);
  const passwordSecretKey = normalizedEngine
    ? CLUSTER_PASSWORD_SECRET_KEYS[normalizedEngine]
    : null;
  const supportedVersions = useMemo(
    () => getDatabaseSupportedVersions(cluster?.engine),
    [cluster?.engine],
  );
  const upgradeableVersions = useMemo(
    () => getDatabaseSupportedUpgradeTargets(cluster?.engine, cluster?.version),
    [cluster?.engine, cluster?.version],
  );
  const versionScopeSummary = useMemo(
    () => getDatabaseVersionScopeSummary(cluster?.engine),
    [cluster?.engine],
  );
  const activeCloneBackups = useMemo(
    () =>
      backupSettings?.recentBackups.filter(
        (run) =>
          (run.status || "").trim().toUpperCase() === "SUCCEEDED" &&
          Boolean(run.filePath),
      ) ?? [],
    [backupSettings],
  );

  useEffect(() => {
    if (!cluster) {
      return;
    }

    const nextClusterId = cluster.clusterId || cluster.name;
    if (initializedClusterIdRef.current === nextClusterId) {
      return;
    }

    initializedClusterIdRef.current = nextClusterId;
    const inferredSize = inferClusterSizeProfileFromStorage(cluster.storage);
    setSizeProfile(inferredSize);
    setInstanceCount(Math.max(1, Number(cluster.instances) || 1));
    setStorageSize(cluster.storage || "");
    setVersionDraft(
      getDatabaseSupportedUpgradeTargets(cluster.engine, cluster.version)[0] ?? "",
    );
    setPasswordDraft("");
    setRotatedPassword(null);
    setCloneProjectName(`${cluster.name}-clone`);
    setCloneDatabaseName("");
    setCloneUsername("");
    setClonePassword("");
    setCloneVersion("");
    setCloneSizeProfile(inferredSize);
    setCloneRunId("");
  }, [cluster]);

  useEffect(() => {
    if (!clusterId || openSection !== "clone") {
      return;
    }

    void dispatch(
      loadDatabaseBackupSettings(clusterId, {
        silent: true,
        targetType: "CLUSTER",
      }),
    );
  }, [clusterId, dispatch, openSection]);

  useEffect(() => {
    if (activeCloneBackups.length > 0 && !cloneRunId) {
      queueMicrotask(() => setCloneRunId(activeCloneBackups[0].id));
    }
  }, [activeCloneBackups, cloneRunId]);

  useEffect(() => {
    if (!clusterId || openSection !== "clone") {
      return;
    }
    const resolvedClusterId = clusterId;

    let cancelled = false;
    const resolvedNamespace = namespace || "default";

    async function loadSourceCredentials() {
      const result = await fetchClusterConsoleCredentials(resolvedNamespace, resolvedClusterId);
      if (cancelled || !result.ok || !result.data) {
        return;
      }

      const nextDatabaseName = result.data.databaseName?.trim() || "";
      const nextUsername = result.data.username?.trim() || "";
      setSourceCloneDatabaseName(nextDatabaseName);
      setSourceCloneUsername(nextUsername);
      setCloneDatabaseName((current) => current.trim().length > 0 ? current : nextDatabaseName);
      setCloneUsername((current) => current.trim().length > 0 ? current : nextUsername);
    }

    void loadSourceCredentials();

    return () => {
      cancelled = true;
    };
  }, [clusterId, namespace, openSection]);

  const hasEditChanges = useMemo(() => {
    if (!cluster) {
      return false;
    }

    const currentSize = inferClusterSizeProfileFromStorage(cluster.storage);
    const currentInstances = Math.max(1, Number(cluster.instances) || 1);
    const currentStorage = (cluster.storage || "").trim();

    return (
      sizeProfile !== currentSize ||
      instanceCount !== currentInstances ||
      storageSize.trim() !== currentStorage
    );
  }, [cluster, instanceCount, sizeProfile, storageSize]);

  const operationsDisabled = !clusterId;
  const currentSizeLabel = formatSizeProfile(sizeProfile);

  async function refreshCluster() {
    if (clusterId) {
      dispatch(loadClusterDeployment(clusterId, { force: true }, namespace));
    }

    if (onRefresh) {
      await onRefresh();
    }
  }

  async function handleEditSave() {
    if (!clusterId) {
      return;
    }

    setSavingEdit(true);

    const result = await updateClusterDeployment(namespace, clusterId, {
      database: {
        instances: Math.max(1, Math.trunc(Number(instanceCount) || 1)),
        storageSize: storageSize.trim() || undefined,
        resource: {
          resourceProfile: sizeProfile.toUpperCase(),
        },
      },
    });

    setSavingEdit(false);

    if (!result.ok) {
      toast.error(result.message || "Could not update this database cluster.");
      return;
    }

    toast.success("Cluster update started.");
    await refreshCluster();
  }

  async function handleUpgrade() {
    if (!clusterId || !versionDraft.trim()) {
      return;
    }

    setUpgrading(true);

    const result = await upgradeClusterDeploymentVersion(namespace, clusterId, {
      version: versionDraft.trim(),
    });

    setUpgrading(false);

    if (!result.ok) {
      toast.error(result.message || "Could not start the cluster version upgrade.");
      return;
    }

    toast.success("Cluster version upgrade started.");
    await refreshCluster();
  }

  async function handleRotatePassword() {
    if (!clusterId || !passwordSecretKey) {
      toast.error("Password rotation is not available for this database engine.");
      return;
    }

    setRotating(true);
    setRotatedPassword(null);

    const nextPassword = passwordDraft.trim() || createPassword();
    const result = await updateClusterDeployment(namespace, clusterId, {
      secrets: {
        [passwordSecretKey]: nextPassword,
      },
    });

    setRotating(false);

    if (!result.ok) {
      toast.error(result.message || "Could not rotate the cluster password.");
      return;
    }

    setPasswordDraft("");
    setRotatedPassword(nextPassword);
    toast.success("Cluster password rotation started.");
    await refreshCluster();
  }

  async function handleCloneFromBackup() {
    if (!clusterId || !cloneRunId || !cloneProjectName.trim()) {
      return;
    }

    setCloning(true);
    const nextClonePassword = clonePassword.trim() || createPassword();

    const result = await cloneClusterDeploymentFromBackup(namespace, {
      sourceClusterId: clusterId,
      backupRunId: cloneRunId,
      projectName: cloneProjectName.trim(),
      databaseName: cloneDatabaseName.trim() || sourceCloneDatabaseName || undefined,
      username: cloneUsername.trim() || sourceCloneUsername || undefined,
      password: nextClonePassword,
      version: cloneVersion.trim() || undefined,
      sizeProfile: cloneSizeProfile,
      storageSize: storageSize.trim() || undefined,
      instances: Math.max(1, Math.trunc(Number(instanceCount) || 1)),
      tlsEnabled: cluster?.tlsEnabled,
      monitoringEnabled: true,
    });

    setCloning(false);

    if (!result.ok || !result.data) {
      toast.error(result.message || "Could not start the cluster clone.");
      return;
    }

    toast.success("Cluster clone started.");
    const cloneResult = result.data as CloneResultWithPossibleIds;
    let nextClusterId =
      normalizeOptionalId(cloneResult.clusterId) ||
      normalizeOptionalId(cloneResult.id);

    if (!nextClusterId) {
      const deployments = await fetchClusterDeployments(namespace);
      const releaseName = normalizeOptionalId(cloneResult.releaseName);
      const cloneName = cloneProjectName.trim();
      const matchedCluster = deployments.data
        ?.filter((item) => {
          if (releaseName && item.releaseName === releaseName) {
            return true;
          }
          return item.name === cloneName;
        })
        .sort((left, right) => {
          const leftCreatedAt = Date.parse(left.createdAt || "");
          const rightCreatedAt = Date.parse(right.createdAt || "");
          return (Number.isNaN(rightCreatedAt) ? 0 : rightCreatedAt) -
            (Number.isNaN(leftCreatedAt) ? 0 : leftCreatedAt);
        })[0];

      nextClusterId = normalizeOptionalId(matchedCluster?.clusterId);
    }

    if (nextClusterId) {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `a8s-dbcluster-success:${nextClusterId}`,
          JSON.stringify({
            projectName: cloneProjectName.trim(),
            databaseName: cloneDatabaseName.trim() || sourceCloneDatabaseName,
            username: cloneUsername.trim() || sourceCloneUsername,
            password: nextClonePassword,
            version: cloneVersion.trim() || cluster?.version || "",
            engine: cluster?.engine || "",
            cloneFromBackup: true,
          }),
        );
        window.sessionStorage.setItem("a8s-dbcluster-last-clone-id", nextClusterId);
      }
      router.push(
        `/project/new/success?architecture=dbcluster&clusterId=${encodeURIComponent(nextClusterId)}`,
      );
    } else {
      toast.error("Clone started, but the new cluster id was not returned yet. Refresh the dashboard and open the cloned cluster from the project list.");
      await refreshCluster();
    }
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
            <span style={fieldLabelStyle()}>Engine</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {formatEngineLabel(cluster?.engine)}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span style={fieldLabelStyle()}>Current size</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {currentSizeLabel}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span style={fieldLabelStyle()}>Instances</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {cluster?.instances ?? instanceCount}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span style={fieldLabelStyle()}>Current version</span>
            <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
              {cluster?.version || "Unknown"}
            </strong>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        <OperationSection
          icon={<ServerCog size={16} color="var(--dashboard-text)" />}
          title="Edit deployment"
          description="Adjust the cluster profile, storage, and replica count."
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
            <div className="grid gap-1.5">
              <label style={fieldLabelStyle()}>Instances</label>
              <input
                type="number"
                min={1}
                value={instanceCount}
                onChange={(event) =>
                  setInstanceCount(Math.max(1, Math.trunc(Number(event.target.value) || 1)))
                }
                style={fieldStyle()}
                disabled={operationsDisabled || savingEdit}
              />
            </div>
            <div className="grid gap-1.5">
              <label style={fieldLabelStyle()}>Storage size</label>
              <input
                value={storageSize}
                onChange={(event) => setStorageSize(event.target.value)}
                placeholder="5Gi"
                style={fieldStyle()}
                disabled={operationsDisabled || savingEdit}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleEditSave()}
              disabled={operationsDisabled || savingEdit || !hasEditChanges}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...primaryButtonStyle(operationsDisabled || savingEdit || !hasEditChanges),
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
              {upgrading ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Rocket size={14} />
              )}
              {upgrading ? "Upgrading..." : "Upgrade"}
            </button>
          </div>
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            {upgradeableVersions.length > 0
              ? `Current version ${cluster?.version || "unknown"}. Only supported newer versions in the allowed scope are available here.`
              : `Current version ${cluster?.version || "unknown"}. Downgrades and PostgreSQL major upgrades are blocked.`}
            {versionScopeSummary ? ` ${versionScopeSummary}` : ""}
          </span>
        </OperationSection>

        <OperationSection
          icon={<KeyRound size={16} color="var(--dashboard-text)" />}
          title="Password rotation"
          description="Rotate the cluster application password and sync the cluster secret."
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
                disabled={operationsDisabled || rotating || !passwordSecretKey}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleRotatePassword()}
              disabled={operationsDisabled || rotating || !passwordSecretKey}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...primaryButtonStyle(operationsDisabled || rotating || !passwordSecretKey),
                alignSelf: "end",
              }}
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
          description="Create a new database cluster from a completed backup run."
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
                  <label style={fieldLabelStyle()}>New cluster name</label>
                  <input
                    value={cloneProjectName}
                    onChange={(event) => setCloneProjectName(event.target.value)}
                    placeholder="New cluster name"
                    style={fieldStyle()}
                    disabled={operationsDisabled || cloning}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Bootstrap database</label>
                  <input
                    value={cloneDatabaseName}
                    readOnly
                    placeholder="Source database"
                    style={readonlyFieldStyle()}
                    aria-readonly="true"
                    title="Kept from the source backup so restore targets the same database."
                  />
                </div>
                <div className="grid gap-1.5">
                  <label style={fieldLabelStyle()}>Bootstrap owner</label>
                  <input
                    value={cloneUsername}
                    readOnly
                    placeholder="Source owner"
                    style={readonlyFieldStyle()}
                    aria-readonly="true"
                    title="Kept from the source backup so CNPG and the app secret use the same owner."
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
                        label: `Use source version${cluster?.version ? ` (${cluster.version})` : ""}`,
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
