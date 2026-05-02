"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { DatabaseBackupSettingsPanel } from "@/components/projects/DatabaseBackupSettingsPanel";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import {
  DetailField,
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type ProjectSettingsState = {
  alias: string;
  note: string;
  failureAlerts: boolean;
  maintenanceMode: boolean;
  protectFromDelete: boolean;
};

const defaultSettings: ProjectSettingsState = {
  alias: "",
  note: "",
  failureAlerts: true,
  maintenanceMode: false,
  protectFromDelete: false,
};

function settingsStorageKey(projectId: string) {
  return `a8s:project-settings:${projectId}`;
}

export function ProjectSettingsSection({
  projectId,
  projectName,
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  projectId: string;
  projectName: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const [settings, setSettings] = useState<ProjectSettingsState>(defaultSettings);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(settingsStorageKey(projectId));
        if (!raw) {
          setSettings(defaultSettings);
          return;
        }
        const parsed = JSON.parse(raw) as Partial<ProjectSettingsState>;
        setSettings({ ...defaultSettings, ...parsed });
      } catch {
        setSettings(defaultSettings);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [projectId]);

  function handleSave() {
    window.localStorage.setItem(
      settingsStorageKey(projectId),
      JSON.stringify(settings),
    );
    setSavedMessage("Project settings saved locally.");
    window.setTimeout(() => setSavedMessage(null), 2200);
  }

  function handleReset() {
    setSettings(defaultSettings);
    window.localStorage.removeItem(settingsStorageKey(projectId));
    setSavedMessage("Project settings reset.");
    window.setTimeout(() => setSavedMessage(null), 2200);
  }

  const hasProjectData =
    databaseDeployments.length > 0 || Boolean(monolithDetail) || Boolean(microserviceProject);
  const activeDatabaseDeploymentId = databaseDeployments[0]?.id ?? null;

  if (!hasProjectData) {
    return (
      <EmptySection
        title="No settings available"
        body="This project does not have editable settings yet."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
        }}
      >
        <WorkspaceStat
          label="Alias"
          value={settings.alias || projectName}
          description="Display name used inside the workspace"
        />
        <WorkspaceStat
          label="Alerts"
          value={settings.failureAlerts ? "On" : "Off"}
          description="Failure notifications"
        />
        <WorkspaceStat
          label="Maintenance"
          value={settings.maintenanceMode ? "Enabled" : "Off"}
          description="Project availability mode"
        />
        <WorkspaceStat
          label="Protection"
          value={settings.protectFromDelete ? "Protected" : "Normal"}
          description="Delete confirmation level"
        />
      </div>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Project settings"
          description="Useful project-level controls and metadata. These settings are mocked locally until the backend settings API is ready."
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <button type="button" onClick={handleReset} style={actionButtonStyle()}>
                <RotateCcw size={14} />
                Reset
              </button>
              <button
                type="button"
                onClick={handleSave}
                style={actionButtonStyle("accent")}
              >
                <Save size={14} />
                Save
              </button>
            </div>
          }
        />

        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
          }}
        >
          <label className="grid gap-1.5">
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
              Display alias
            </span>
            <input
              value={settings.alias}
              onChange={(event) =>
                setSettings((current) => ({ ...current, alias: event.target.value }))
              }
              placeholder={projectName}
              style={{
                minHeight: 40,
                padding: "0 12px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
                outline: "none",
                ...typography.bodySm,
              }}
            />
          </label>

          <label className="grid gap-1.5" style={{ gridColumn: "1 / -1" }}>
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
              Operator note
            </span>
            <textarea
              value={settings.note}
              onChange={(event) =>
                setSettings((current) => ({ ...current, note: event.target.value }))
              }
              placeholder="Add rollout notes, escalation context, or runtime warnings..."
              style={{
                minHeight: 96,
                padding: "12px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
                outline: "none",
                resize: "vertical",
                ...typography.bodySm,
              }}
            />
          </label>
        </div>

        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
          }}
        >
          {[
            {
              key: "failureAlerts",
              title: "Failure alerts",
              description: "Notify operators when this project reports unhealthy deploys.",
            },
            {
              key: "maintenanceMode",
              title: "Maintenance mode",
              description: "Mark this project as being under active maintenance.",
            },
            {
              key: "protectFromDelete",
              title: "Protect from delete",
              description: "Require an extra confirmation before destructive actions.",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 cursor-pointer"
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
              }}
            >
              <div className="grid gap-1">
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  {item.title}
                </span>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
                  {item.description}
                </span>
              </div>
              <input
                type="checkbox"
                checked={
                  settings[item.key as keyof ProjectSettingsState] as boolean
                }
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    [item.key]: event.target.checked,
                  }))
                }
                style={{ marginTop: 4 }}
              />
            </label>
          ))}
        </div>

        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
          }}
        >
          <DetailField label="Project ID" value={projectId} fullWidth monospace />
          {databaseDeployments.length > 0 ? (
            <>
              <DetailField label="Engine" value={databaseDeployments[0].engine} />
              <DetailField label="Version" value={databaseDeployments[0].version} />
              <DetailField label="Storage" value={databaseDeployments[0].storageSize} />
              <DetailField label="Namespace" value={databaseDeployments[0].namespace} />
            </>
          ) : null}
          {monolithDetail ? (
            <>
              <DetailField label="Framework" value={monolithDetail.project.framework || "Pending"} />
              <DetailField label="Branch" value={monolithDetail.project.branch || "main"} />
              <DetailField label="Auto Deploy" value={monolithDetail.project.autoDeployEnabled ? "Enabled" : "Disabled"} />
              <DetailField label="Trigger" value={monolithDetail.project.autoDeployTrigger} />
            </>
          ) : null}
          {microserviceProject ? (
            <>
              <DetailField label="Services" value={String(microserviceProject.services.length)} />
              <DetailField label="Branch" value={microserviceProject.branch || "main"} />
              <DetailField label="Auto Deploy" value={microserviceProject.autoDeployEnabled ? "Enabled" : "Disabled"} />
              <DetailField label="Namespace" value={microserviceProject.readiness?.namespace || microserviceProject.workspaceNamespace || "Pending"} />
            </>
          ) : null}
        </div>

        {savedMessage ? (
          <span style={{ ...typography.bodySm, color: "var(--dashboard-accent)" }}>
            {savedMessage}
          </span>
        ) : null}
      </WorkspaceSurface>

      {activeDatabaseDeploymentId ? (
        <DatabaseBackupSettingsPanel deploymentId={activeDatabaseDeploymentId} />
      ) : null}
    </div>
  );
}
