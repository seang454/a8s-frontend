"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { updateDatabaseDeploymentSettings } from "@/lib/live-project-client";

import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { loadDatabaseDeployment } from "@/store/slices/database-deployments-slice";
import {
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

export function DatabaseSettingsSection({
  deploymentId,
  deployment,
}: {
  deploymentId: string;
  deployment: DatabaseDeploymentRecord | null;
}) {
  const dispatch = useAppDispatch();
  const feedbackToastIdRef = useRef<string | number | null>(null);
  const [settings, setSettings] = useState<ProjectSettingsState>(defaultSettings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (deployment) {
      queueMicrotask(() => {
        setSettings({
          alias: deployment.alias || "",
          note: deployment.operatorNote || "",
          failureAlerts: deployment.failureAlerts ?? true,
          maintenanceMode: deployment.maintenanceMode ?? false,
          protectFromDelete: deployment.protectFromDelete ?? false,
        });
      });
    }
  }, [deployment]);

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

    toast.success(message, {
      duration: 3000,
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const result = await updateDatabaseDeploymentSettings(deploymentId, {
        alias: settings.alias,
        operatorNote: settings.note,
        failureAlerts: settings.failureAlerts,
        maintenanceMode: settings.maintenanceMode,
        protectFromDelete: settings.protectFromDelete
      });
      
      if (!result.ok) {
        throw new Error(result.message || "Failed to save database settings");
      }
      
      showFeedbackToast("Database settings saved successfully.");
      dispatch(loadDatabaseDeployment(deploymentId, { force: true }));
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : "Failed to sync settings to backend.";
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <WorkspaceSurface>
        <WorkspaceSectionHeader
          title="General Settings"
          description="Basic information and configuration for your database deployment."
        />

        <div className="grid gap-6">
          <div style={fieldContainerStyle} className="flex flex-col gap-3">
            <label style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              Display Alias
            </label>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
              A friendly name to display in the UI instead of the raw deployment name.
            </span>
            <input
              type="text"
              placeholder="e.g. Production Primary DB"
              value={settings.alias}
              onChange={(e) => setSettings((s) => ({ ...s, alias: e.target.value }))}
              style={inputStyle}
            />
          </div>

          <div style={fieldContainerStyle} className="flex flex-col gap-3">
            <label style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              Operator Note
            </label>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
              Context or instructions for other team members managing this database.
            </span>
            <textarea
              placeholder="Add rollout notes, escalation context, or runtime warnings..."
              value={settings.note}
              onChange={(e) => setSettings((s) => ({ ...s, note: e.target.value }))}
              style={{
                ...inputStyle,
                minHeight: 100,
                padding: "12px 14px",
                resize: "vertical",
              }}
            />
          </div>
        </div>
      </WorkspaceSurface>

      <WorkspaceSurface>
        <WorkspaceSectionHeader
          title="Operational Configuration"
          description="Control alerts, maintenance status, and protection settings."
        />

        <div className="grid gap-4">
          <ToggleRow
            title="Failure Alerts"
            description="Notify operators when this database reports unhealthy states."
            checked={settings.failureAlerts}
            onChange={(c) => setSettings((s) => ({ ...s, failureAlerts: c }))}
          />
          <ToggleRow
            title="Maintenance Mode"
            description="Mark this database as being under active maintenance."
            checked={settings.maintenanceMode}
            onChange={(c) => setSettings((s) => ({ ...s, maintenanceMode: c }))}
          />
          <ToggleRow
            title="Protect from delete"
            description="Require an extra confirmation before destructive actions."
            checked={settings.protectFromDelete}
            onChange={(c) => setSettings((s) => ({ ...s, protectFromDelete: c }))}
          />
        </div>
      </WorkspaceSurface>

      <div className="flex items-center gap-3 justify-end pt-4 border-t border-(--dashboard-border)">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg transition-all active:scale-[0.98] disabled:opacity-50"
          style={actionButtonStyle("accent")}
        >
          <Save className="w-4 h-4" />
          <span style={{ ...typography.bodyStrong, fontSize: 16 }}>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>
    </div>
  );
}
