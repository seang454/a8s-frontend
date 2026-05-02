"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArchiveRestore,
  KeyRound,
  LoaderCircle,
  RefreshCcw,
  Rocket,
  Save,
  ServerCog,
} from "lucide-react";
import {
  cloneDatabaseDeploymentFromBackup,
  fetchDatabaseDeploymentBackupSettings,
  restartDatabaseDeployment,
  rotateDatabaseDeploymentPassword,
  updateDatabaseDeployment,
  upgradeDatabaseDeploymentVersion,
} from "@/lib/database-deployment-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  DatabaseDeploymentBackupRunRecord,
  DatabaseDeploymentRecord,
  DatabaseDeploymentSizeProfile,
} from "@/types/database-deployment";

type DatabaseOperationsPanelProps = {
  deployment: DatabaseDeploymentRecord | null;
  refreshNonce?: number;
  onRefresh?: (options?: { refreshCredentials?: boolean }) => Promise<void> | void;
};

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
    minHeight: 42,
    padding: "0 12px",
    borderRadius: borderRadius.lg,
    border: "1px solid var(--dashboard-border)",
    background: "var(--dashboard-panel-soft)",
    color: "var(--dashboard-text)",
    outline: "none",
  } as const;
}

export function DatabaseOperationsPanel({
  deployment,
  refreshNonce = 0,
  onRefresh,
}: DatabaseOperationsPanelProps) {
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
  const [recentBackups, setRecentBackups] = useState<
    DatabaseDeploymentBackupRunRecord[]
  >([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!deployment) {
      return;
    }

    const handle = window.setTimeout(() => {
      const inferredSize = inferSizeProfileFromStorage(deployment.storageSize);
      setSizeProfile(inferredSize);
      setNetworkPolicyEnabled(Boolean(deployment.networkPolicyEnabled));
      setVersionDraft(deployment.version);
      setCloneProjectName(`${deployment.projectName}-clone`);
      setCloneDatabaseName(deployment.databaseName || "");
      setCloneUsername(deployment.username || "");
      setCloneVersion(deployment.version || "");
      setCloneSizeProfile(inferredSize);
      setRotatedPassword(null);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [deployment]);

  useEffect(() => {
    const activeDeploymentId = deployment?.id;
    if (!activeDeploymentId) {
      const handle = window.setTimeout(() => {
        setRecentBackups([]);
        setCloneRunId("");
      }, 0);
      return () => window.clearTimeout(handle);
    }

    async function loadBackups(deploymentId: string) {
      // Defer state updates to avoid synchronous setState warning
      await Promise.resolve();
      setLoadingBackups(true);
      const result = await fetchDatabaseDeploymentBackupSettings(deploymentId);
      setLoadingBackups(false);

      if (!result.ok || !result.data) {
        return;
      }

      const backups = result.data.recentBackups.filter(
        (run) =>
          (run.status || "").trim().toUpperCase() === "SUCCEEDED" &&
          Boolean(run.filePath),
      );
      setRecentBackups(backups);
      if (backups.length > 0 && !cloneRunId) {
        setCloneRunId(backups[0].id);
      }
    }

    const handle = window.setTimeout(() => {
      void loadBackups(activeDeploymentId);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [deployment?.id, refreshNonce]);

  const operationsDisabled = !deployment?.id;
  const activeCloneBackups = useMemo(() => recentBackups, [recentBackups]);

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
      setError(result.message || "Could not update this deployment.");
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
      setError(result.message || "Could not start the version upgrade.");
      return;
    }

    setMessage("Version upgrade started.");
    await refresh();
  }

  async function handleRestart() {
    if (!deployment?.id) {
      return;
    }

    setRestarting(true);
    setError(null);
    setMessage(null);

    const result = await restartDatabaseDeployment(deployment.id);
    setRestarting(false);

    if (!result.ok || !result.data) {
      setError(result.message || "Could not restart this deployment.");
      return;
    }

    setMessage("Restart started.");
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
      setError(result.message || "Could not rotate the password.");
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
      setError(result.message || "Could not start the database clone.");
      return;
    }

    setMessage("Clone deployment started.");
    await refresh();
  }

  return (
    <article
      className="grid gap-4 p-4.5"
      style={{
        height: "100%",
        alignContent: "start",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
      }}
    >
      <div className="grid gap-1">
        <h3
          className="type-body-strong m-0"
          style={{ color: "var(--dashboard-text)", fontSize: 16 }}
        >
          Database Operations
        </h3>
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
          Manage sizing, restart the workload, rotate credentials, upgrade the version, or clone from an existing backup.
        </p>
      </div>

      <div className="grid gap-3">
        <div className="grid gap-2">
          <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            Edit deployment
          </span>
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
          >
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
            <label
              className="inline-flex items-center gap-3"
              style={{
                ...fieldStyle(),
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
              disabled={operationsDisabled || savingEdit}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...fieldStyle(),
                justifyContent: "center",
                cursor: operationsDisabled || savingEdit ? "not-allowed" : "pointer",
              }}
            >
              {savingEdit ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}
              Save
            </button>
          </div>
        </div>

        <div className="grid gap-2">
          <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            Version upgrade
          </span>
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
          >
            <input
              value={versionDraft}
              onChange={(event) => setVersionDraft(event.target.value)}
              placeholder="Version"
              style={fieldStyle()}
              disabled={operationsDisabled || upgrading}
            />
            <button
              type="button"
              onClick={() => void handleUpgrade()}
              disabled={operationsDisabled || upgrading || !versionDraft.trim()}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...fieldStyle(),
                justifyContent: "center",
                cursor:
                  operationsDisabled || upgrading || !versionDraft.trim()
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {upgrading ? <LoaderCircle size={14} className="animate-spin" /> : <Rocket size={14} />}
              Upgrade
            </button>
          </div>
        </div>

        <div className="grid gap-2">
          <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            Restart and password rotation
          </span>
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
          >
            <button
              type="button"
              onClick={() => void handleRestart()}
              disabled={operationsDisabled || restarting}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...fieldStyle(),
                justifyContent: "center",
                cursor: operationsDisabled || restarting ? "not-allowed" : "pointer",
              }}
            >
              {restarting ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <RefreshCcw size={14} />
              )}
              Restart
            </button>
            <input
              value={passwordDraft}
              onChange={(event) => setPasswordDraft(event.target.value)}
              placeholder="Leave empty to auto-generate"
              style={fieldStyle()}
              disabled={operationsDisabled || rotating}
            />
            <button
              type="button"
              onClick={() => void handleRotatePassword()}
              disabled={operationsDisabled || rotating}
              className="inline-flex items-center justify-center gap-2 border-0"
              style={{
                ...fieldStyle(),
                justifyContent: "center",
                cursor: operationsDisabled || rotating ? "not-allowed" : "pointer",
              }}
            >
              {rotating ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <KeyRound size={14} />
              )}
              Rotate password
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
        </div>

        <div className="grid gap-2">
          <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            Clone / import from backup
          </span>
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}
          >
            <select
              value={cloneRunId}
              onChange={(event) => setCloneRunId(event.target.value)}
              style={fieldStyle()}
              disabled={operationsDisabled || cloning || loadingBackups}
            >
              {loadingBackups ? (
                <option value="">Loading backups…</option>
              ) : activeCloneBackups.length === 0 ? (
                <option value="">No completed backups</option>
              ) : (
                activeCloneBackups.map((run) => (
                  <option key={run.id} value={run.id}>
                    {run.triggerType === "SCHEDULED" ? "Scheduled" : "Manual"} ·{" "}
                    {new Date(run.startedAt || run.completedAt || "").toLocaleString()}
                  </option>
                ))
              )}
            </select>
            <input
              value={cloneProjectName}
              onChange={(event) => setCloneProjectName(event.target.value)}
              placeholder="New project name"
              style={fieldStyle()}
              disabled={operationsDisabled || cloning}
            />
            <input
              value={cloneDatabaseName}
              onChange={(event) => setCloneDatabaseName(event.target.value)}
              placeholder="Database name"
              style={fieldStyle()}
              disabled={operationsDisabled || cloning}
            />
            <input
              value={cloneUsername}
              onChange={(event) => setCloneUsername(event.target.value)}
              placeholder="Username"
              style={fieldStyle()}
              disabled={operationsDisabled || cloning}
            />
            <input
              value={cloneVersion}
              onChange={(event) => setCloneVersion(event.target.value)}
              placeholder="Version"
              style={fieldStyle()}
              disabled={operationsDisabled || cloning}
            />
            <select
              value={cloneSizeProfile}
              onChange={(event) =>
                setCloneSizeProfile(event.target.value as DatabaseDeploymentSizeProfile)
              }
              style={fieldStyle()}
              disabled={operationsDisabled || cloning}
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
            <input
              value={clonePassword}
              onChange={(event) => setClonePassword(event.target.value)}
              placeholder="Optional password override"
              style={fieldStyle()}
              disabled={operationsDisabled || cloning}
            />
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
            style={{
              ...typography.bodySm,
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
              color: "var(--dashboard-text)",
              cursor:
                operationsDisabled || cloning || !cloneRunId || !cloneProjectName.trim()
                  ? "not-allowed"
                  : "pointer",
              opacity:
                operationsDisabled || cloning || !cloneRunId || !cloneProjectName.trim()
                  ? 0.6
                  : 1,
            }}
          >
            {cloning ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <ArchiveRestore size={14} />
            )}
            Clone from backup
          </button>
        </div>
      </div>

      {error ? (
        <p style={{ ...typography.bodySm, margin: 0, color: "#fca5a5" }}>
          {error}
        </p>
      ) : null}
      {message ? (
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-accent)" }}>
          {message}
        </p>
      ) : null}
    </article>
  );
}
