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
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  return (
    <label
      className="a8s-glass-subcard rounded-xl flex items-start justify-between gap-4 cursor-pointer"
      style={{
        padding: "15px 16px",
      }}
    >
      <div className="grid gap-1">
        <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
          {t(title)}
        </span>
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
          {t(description)}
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
          transition: "all 180ms ease-out",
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
            transition: "all 180ms ease-out",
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
  const { t } = useDashboardI18n();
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
          title={t("General Settings")}
          description={t("Basic information and configuration for your database deployment.")}
        />

        <div className="grid gap-6">
          <div className="a8s-glass-subcard rounded-xl p-4 flex flex-col gap-3">
            <label style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              {t("Display Alias")}
            </label>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
              {t("A friendly name to display in the UI instead of the raw deployment name.")}
            </span>
            <input
              type="text"
              placeholder={t("e.g. Production Primary DB")}
              value={settings.alias}
              onChange={(e) => setSettings((s) => ({ ...s, alias: e.target.value }))}
              className="a8s-form-input"
            />
          </div>

          <div className="a8s-glass-subcard rounded-xl p-4 flex flex-col gap-3">
            <label style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              {t("Operator Note")}
            </label>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
              {t("Context or instructions for other team members managing this database.")}
            </span>
            <textarea
              placeholder={t("Add rollout notes, escalation context, or runtime warnings...")}
              value={settings.note}
              onChange={(e) => setSettings((s) => ({ ...s, note: e.target.value }))}
              className="a8s-form-input"
              style={{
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
          title={t("Operational Configuration")}
          description={t("Control alerts, maintenance status, and protection settings.")}
        />

        <div className="grid gap-4">
          <ToggleRow
            title={t("Failure Alerts")}
            description={t("Notify operators when this database reports unhealthy states.")}
            checked={settings.failureAlerts}
            onChange={(c) => setSettings((s) => ({ ...s, failureAlerts: c }))}
          />
          <ToggleRow
            title={t("Maintenance Mode")}
            description={t("Mark this database as being under active maintenance.")}
            checked={settings.maintenanceMode}
            onChange={(c) => setSettings((s) => ({ ...s, maintenanceMode: c }))}
          />
          <ToggleRow
            title={t("Protect from delete")}
            description={t("Require an extra confirmation before destructive actions.")}
            checked={settings.protectFromDelete}
            onChange={(c) => setSettings((s) => ({ ...s, protectFromDelete: c }))}
          />
        </div>
      </WorkspaceSurface>

      <div className="flex items-center gap-3 justify-end pt-4 border-t border-[var(--app-border)]">
        <button
          onClick={handleSave}
          disabled={saving}
          className="a8s-btn-primary px-4 py-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span style={{ ...typography.bodyStrong, fontSize: 14 }}>{saving ? t("Saving...") : t("Save Settings")}</span>
        </button>
      </div>
    </div>
  );
}
