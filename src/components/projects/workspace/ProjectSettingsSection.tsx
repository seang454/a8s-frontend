"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { RotateCcw, Save } from "lucide-react";
import { AppStatusToast } from "@/components/feedback/AppStatusToast";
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

const fieldContainerStyle = {
  padding: "16px",
  borderRadius: borderRadius.xl,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
} as const;

const inputStyle = {
  minHeight: 44,
  padding: "0 14px",
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background: "var(--dashboard-panel)",
  color: "var(--dashboard-text)",
  outline: "none",
  ...typography.bodySm,
} as const;

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      className="flex items-start justify-between gap-4 cursor-pointer"
      style={{
        padding: "15px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
      }}
    >
      <div className="grid gap-1">
        <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
          {title}
        </span>
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
          {description}
        </span>
      </div>

      <span
        aria-hidden="true"
        style={{
          position: "relative",
          width: 46,
          height: 28,
          minWidth: 46,
          borderRadius: borderRadius.pill,
          border: checked
            ? "1px solid color-mix(in srgb, var(--dashboard-accent) 36%, var(--dashboard-border) 64%)"
            : "1px solid var(--dashboard-border)",
          background: checked
            ? "color-mix(in srgb, var(--dashboard-accent) 20%, var(--dashboard-panel) 80%)"
            : "var(--dashboard-panel)",
          transition: "all 160ms ease",
          marginTop: 2,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 3,
            left: checked ? 21 : 3,
            width: 20,
            height: 20,
            borderRadius: borderRadius.circle,
            background: checked ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
            transition: "all 160ms ease",
          }}
        />
      </span>

      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        style={{ display: "none" }}
      />
    </label>
  );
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
  const feedbackToastIdRef = useRef<string | number | null>(null);
  const [settings, setSettings] = useState<ProjectSettingsState>(defaultSettings);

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

  useEffect(() => {
    return () => {
      if (feedbackToastIdRef.current !== null) {
        toast.dismiss(feedbackToastIdRef.current);
        feedbackToastIdRef.current = null;
      }
    };
  }, []);

  function showFeedbackToast(message: string) {
    if (feedbackToastIdRef.current !== null) {
      toast.dismiss(feedbackToastIdRef.current);
      feedbackToastIdRef.current = null;
    }

    feedbackToastIdRef.current = toast.custom(
      (toastId) => (
        <AppStatusToast
          tone="success"
          title="Saved"
          message={message}
          onDismiss={() => {
            toast.dismiss(toastId);
            feedbackToastIdRef.current = null;
          }}
        />
      ),
      {
        duration: 3000,
      },
    );
  }

  function handleSave() {
    window.localStorage.setItem(
      settingsStorageKey(projectId),
      JSON.stringify(settings),
    );
    showFeedbackToast("Project settings saved in this browser.");
  }

  function handleReset() {
    setSettings(defaultSettings);
    window.localStorage.removeItem(settingsStorageKey(projectId));
    showFeedbackToast("Project settings reset.");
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
          description="Useful project-level controls and metadata. These settings save in this browser until the backend settings API is ready."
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
          className="grid gap-4"
          style={{
            gridTemplateColumns: "minmax(0, 1.05fr) minmax(0, 0.95fr)",
          }}
        >
          <div className="grid gap-3">
            <div style={fieldContainerStyle}>
              <div className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Display alias
                </span>
                <input
                  value={settings.alias}
                  onChange={(event) =>
                    setSettings((current) => ({ ...current, alias: event.target.value }))
                  }
                  placeholder={projectName}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={fieldContainerStyle}>
              <div className="grid gap-1.5">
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
                    ...inputStyle,
                    minHeight: 140,
                    padding: "12px 14px",
                    resize: "vertical",
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3">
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
              <ToggleRow
                key={item.key}
                title={item.title}
                description={item.description}
                checked={settings[item.key as keyof ProjectSettingsState] as boolean}
                onChange={(next) =>
                  setSettings((current) => ({
                    ...current,
                    [item.key]: next,
                  }))
                }
              />
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          <WorkspaceSectionHeader
            title="Runtime details"
            description="Current deployment metadata for this project."
          />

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
        </div>
      </WorkspaceSurface>

      {activeDatabaseDeploymentId ? (
        <DatabaseBackupSettingsPanel deploymentId={activeDatabaseDeploymentId} />
      ) : null}
    </div>
  );
}
