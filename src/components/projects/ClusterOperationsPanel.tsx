"use client";

import { memo, type ReactNode, useEffect, useMemo, useState } from "react";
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
import { updateClusterDeployment } from "@/lib/cluster-deployment-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { loadClusterDeployment } from "@/store/slices/cluster-deployments-slice";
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

const CLUSTER_PASSWORD_SECRET_KEYS: Partial<Record<DatabaseEngineId, string>> = {
  postgresql: "pgPassword",
  mongodb: "mongoPassword",
  mysql: "mysqlPassword",
  redis: "redisPassword",
  cassandra: "cassandraPassword",
};

function inferClusterSizeProfileFromStorage(storageSize?: string): DatabaseDeploymentSizeProfile {
  const normalized = (storageSize || "").trim().toLowerCase();
  if (normalized === "1gi" || normalized === "2gi") {
    return "small";
  }
  if (normalized === "5gi" || normalized === "8gi") {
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

export const ClusterOperationsPanel = memo(function ClusterOperationsPanel({
  cluster,
  onRefresh,
}: ClusterOperationsPanelProps) {
  const dispatch = useAppDispatch();
  const [sizeProfile, setSizeProfile] = useState<DatabaseDeploymentSizeProfile>("small");
  const [instanceCount, setInstanceCount] = useState(1);
  const [storageSize, setStorageSize] = useState("");
  const [passwordDraft, setPasswordDraft] = useState("");
  const [rotatedPassword, setRotatedPassword] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [openSection, setOpenSection] = useState<ClusterOperationSectionId | null>("edit");

  const clusterId = cluster?.clusterId ?? null;
  const namespace = cluster?.namespace?.trim() || "default";
  const passwordSecretKey = cluster?.engine
    ? CLUSTER_PASSWORD_SECRET_KEYS[cluster.engine]
    : null;

  useEffect(() => {
    if (!cluster) {
      return;
    }

    window.setTimeout(() => {
      setSizeProfile(inferClusterSizeProfileFromStorage(cluster.storage));
      setInstanceCount(Math.max(1, Number(cluster.instances) || 1));
      setStorageSize(cluster.storage || "");
      setPasswordDraft("");
      setRotatedPassword(null);
    }, 0);
  }, [cluster]);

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
              <select
                value={sizeProfile}
                onChange={(event) =>
                  setSizeProfile(event.target.value as DatabaseDeploymentSizeProfile)
                }
                style={fieldStyle()}
                disabled={operationsDisabled || savingEdit}
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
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
          description="Upgrade the database cluster when the cluster API exposes version changes."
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
              <select value="" style={fieldStyle()} disabled>
                <option value="">Cluster version upgrade is not available yet</option>
              </select>
            </div>
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{ ...primaryButtonStyle(true), alignSelf: "end" }}
            >
              <Rocket size={14} />
              Upgrade
            </button>
          </div>
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            Current version {cluster?.version || "unknown"}. The backend cluster patch API
            does not accept engine version changes yet.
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
              <select value="" style={fieldStyle()} disabled>
                <option value="">Cluster clone from backup is not available yet</option>
              </select>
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
                <input placeholder="New cluster name" style={fieldStyle()} disabled />
                <input placeholder="Bootstrap database" style={fieldStyle()} disabled />
                <input placeholder="Bootstrap owner" style={fieldStyle()} disabled />
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled
            className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
            style={primaryButtonStyle(true)}
          >
            <ArchiveRestore size={14} />
            Clone from backup
          </button>
        </OperationSection>
      </div>
    </div>
  );
});
