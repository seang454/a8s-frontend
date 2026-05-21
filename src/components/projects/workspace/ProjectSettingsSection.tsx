"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { mutate } from "swr";
import { Mail, MessageCircleMore, RotateCcw, Save, Trash2 } from "lucide-react";
import { DatabaseBackupSettingsPanel } from "@/components/projects/DatabaseBackupSettingsPanel";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { fetchAlertSettings, updateProjectAlertConfig } from "@/store/slices/alerts-slice";
import {
  updateClusterSettings,
  updateDatabaseDeploymentSettings,
  updateLiveProjectSettings,
} from "@/lib/live-project-client";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";
import { loadDatabaseDeployments } from "@/store/slices/database-deployments-slice";

import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";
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
  telegramNotifications: boolean;
  gmailNotifications: boolean;
  backupAlerts: boolean;
  telegramChannelName: string;
  telegramChatId: string;
  telegramBotToken: string;
  gmailAddress: string;
};

const defaultSettings: ProjectSettingsState = {
  alias: "",
  note: "",
  failureAlerts: true,
  maintenanceMode: false,
  protectFromDelete: false,
  telegramNotifications: false,
  gmailNotifications: false,
  backupAlerts: true,
  telegramChannelName: "",
  telegramChatId: "",
  telegramBotToken: "",
  gmailAddress: "",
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

function CompactSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label 
      className="flex items-center justify-between py-2 px-3 rounded-lg border border-white/5 hover:bg-white/5 transition-colors cursor-pointer select-none"
      style={{ background: "color-mix(in srgb, var(--dashboard-panel) 60%, transparent)" }}
    >
      <div className="grid gap-0.5">
        <span className="text-xs font-semibold" style={{ color: "var(--dashboard-text)" }}>{label}</span>
        <span className="text-[10px]" style={{ color: "var(--dashboard-muted)" }}>{description}</span>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4.5 h-4.5 rounded border-gray-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
        style={{ accentColor: "var(--dashboard-accent)" }}
      />
    </label>
  );
}

export function ProjectSettingsSection({
  projectId,
  projectName,
  databaseDeployments,
  clusterProject,
  monolithDetail,
  microserviceProject,
}: {
  projectId: string;
  projectName: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  clusterProject: ClusterConfigRecord | null;
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const dispatch = useAppDispatch();
  const { projectConfigs } = useAppSelector(state => state.alerts);
  const currentConfig = projectConfigs.find(p => p.projectId === projectId || p.projectName === projectName);

  const feedbackToastIdRef = useRef<string | number | null>(null);
  const [settings, setSettings] = useState<ProjectSettingsState>(defaultSettings);
  const [isEditingTelegram, setIsEditingTelegram] = useState(false);
  const [isEditingGmail, setIsEditingGmail] = useState(false);
  const activeDatabaseDeploymentId = databaseDeployments[0]?.id ?? null;
  const activeClusterDeploymentId = clusterProject?.clusterId ?? null;

  useEffect(() => {
    dispatch(fetchAlertSettings());
  }, [dispatch]);

  useEffect(() => {
    if (currentConfig) {
      queueMicrotask(() => {
        setSettings(prev => ({
          ...prev,
          telegramNotifications: currentConfig.telegramEnabled,
          gmailNotifications: currentConfig.emailEnabled,
          backupAlerts: currentConfig.backupAlertsEnabled,
          telegramChannelName: currentConfig.telegramChannelName || "",
          telegramChatId: currentConfig.telegramChatId || "",
          telegramBotToken: currentConfig.telegramBotToken || "",
          gmailAddress: currentConfig.emailAddress || "",
        }));
        
        // If already configured and enabled, show the card (not the editor)
        if (currentConfig.telegramEnabled) {
          setIsEditingTelegram(false);
        }
        if (currentConfig.emailEnabled) {
          setIsEditingGmail(false);
        }
      });
    }
  }, [currentConfig]);

  useEffect(() => {
    const projectDetail = monolithDetail?.project || microserviceProject;
    if (projectDetail) {
      queueMicrotask(() => {
        setSettings((prev) => ({
          ...prev,
          alias: projectDetail.alias || "",
          note: projectDetail.operatorNote || "",
          failureAlerts: projectDetail.failureAlerts ?? true,
          maintenanceMode: projectDetail.maintenanceMode ?? false,
          protectFromDelete: projectDetail.protectFromDelete ?? false,
        }));
      });
      return;
    }

    if (clusterProject) {
      queueMicrotask(() => {
        setSettings((prev) => ({
          ...prev,
          alias: clusterProject.alias || "",
          note: clusterProject.operatorNote || "",
          failureAlerts: clusterProject.failureAlerts ?? true,
          maintenanceMode: clusterProject.maintenanceMode ?? false,
          protectFromDelete: clusterProject.protectFromDelete ?? false,
        }));
      });
      return;
    }

    const databaseDeployment = databaseDeployments[0];
    if (databaseDeployment) {
      queueMicrotask(() => {
        setSettings((prev) => ({
          ...prev,
          alias: databaseDeployment.alias || "",
          note: databaseDeployment.operatorNote || "",
          failureAlerts: databaseDeployment.failureAlerts ?? true,
          maintenanceMode: databaseDeployment.maintenanceMode ?? false,
          protectFromDelete: databaseDeployment.protectFromDelete ?? false,
        }));
      });
    }
  }, [clusterProject, databaseDeployments, monolithDetail, microserviceProject]);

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

  async function persistAlertSettings(nextSettings: ProjectSettingsState) {
    try {
      const metadataUpdates = {
        alias: nextSettings.alias,
        operatorNote: nextSettings.note,
        failureAlerts: nextSettings.failureAlerts,
        maintenanceMode: nextSettings.maintenanceMode,
        protectFromDelete: nextSettings.protectFromDelete
      };

      const result = clusterProject
        ? await updateClusterSettings(clusterProject.namespace, clusterProject.clusterId, metadataUpdates)
        : activeDatabaseDeploymentId
          ? await updateDatabaseDeploymentSettings(activeDatabaseDeploymentId, metadataUpdates)
          : await updateLiveProjectSettings(projectId, metadataUpdates);
      
      if (!result.ok) {
        throw new Error(result.message || "Failed to save project settings");
      }

      try {
        await dispatch(updateProjectAlertConfig({
          id: projectId,
          updates: {
            telegramEnabled: nextSettings.telegramNotifications,
            emailEnabled: nextSettings.gmailNotifications,
            backupAlertsEnabled: nextSettings.backupAlerts,
            telegramChannelName: nextSettings.telegramChannelName,
            telegramChatId: nextSettings.telegramChatId,
            telegramBotToken: nextSettings.telegramBotToken,
            emailAddress: nextSettings.gmailAddress,
          }
        })).unwrap();
      } catch (alertError) {
        toast.warning(
          alertError instanceof Error
            ? `Project settings saved, but alert channel sync failed: ${alertError.message}`
            : "Project settings saved, but alert channel sync failed."
        );
      }

      if (clusterProject?.namespace) {
        void dispatch(loadClusterDeployments(true, clusterProject.namespace));
      } else if (activeDatabaseDeploymentId) {
        void dispatch(loadDatabaseDeployments(true));
      }
      
      setIsEditingTelegram(false);
      setIsEditingGmail(false);
      showFeedbackToast("Project settings saved successfully.");
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : "Failed to sync alert settings to backend.";
      toast.error(errorMessage);
    }
  }

  async function handleSave() {
    await persistAlertSettings(settings);
  }

  function handleReset() {
    setSettings(defaultSettings);
    showFeedbackToast("Project settings reset.");
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId);
  const isDatabaseProject =
    Boolean(clusterProject) || databaseDeployments.length > 0 || isUuid;
  const hasProjectData =
    databaseDeployments.length > 0 ||
    Boolean(clusterProject) ||
    Boolean(monolithDetail) ||
    Boolean(microserviceProject);

  if (!hasProjectData) {
    return (
      <EmptySection
        title="No settings available"
        body="This project does not have editable settings yet."
      />
    );
  }

  const headerActions = (
    <div className="flex items-center gap-2 flex-wrap">
      <button type="button" onClick={handleReset} style={actionButtonStyle()}>
        <RotateCcw size={14} />
        Reset
      </button>
      <button
        type="button"
        onClick={handleSave}
        style={actionButtonStyle("accent")}
        className="text-white!"
      >
        <Save size={14} />
        Save Settings
      </button>
    </div>
  );

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6"
      >
        <WorkspaceStat
          label="Alias"
          value={settings.alias || projectName}
        />
        <WorkspaceStat
          label="Alerts"
          value={settings.failureAlerts ? "On" : "Off"}
        />
        <WorkspaceStat
          label="Maintenance"
          value={settings.maintenanceMode ? "Enabled" : "Off"}
        />
        <WorkspaceStat
          label="Protection"
          value={settings.protectFromDelete ? "Protected" : "Normal"}
        />
        <WorkspaceStat
          label="Telegram"
          value={settings.telegramNotifications ? "On" : "Off"}
        />
        <WorkspaceStat
          label="Gmail"
          value={settings.gmailNotifications ? "On" : "Off"}
        />
      </div>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="General Settings"
          description="Configure display settings, alias names, and operational constraints for the deployment."
          actions={headerActions}
        />

        <div
          className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-4"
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
      </WorkspaceSurface>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Notifications & Alerts"
          description="Configure project-specific notification channels. These settings override global defaults for this project."
          actions={headerActions}
        />
        
        <div className="grid gap-3">
          {settings.telegramNotifications && !isEditingTelegram ? (
            <div 
              className="flex flex-col gap-3 p-4"
              style={{
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div 
                    className="w-10 h-10 rounded-xl grid place-items-center"
                    style={{ background: "color-mix(in srgb, var(--dashboard-accent) 15%, transparent)", color: "var(--dashboard-accent)" }}
                  >
                    <MessageCircleMore size={20} />
                  </div>
                  <div className="grid gap-0.5">
                    <div style={{ ...typography.bodyStrong }}>{settings.telegramChannelName || "Telegram Notifications"}</div>
                    <div style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      {settings.telegramChatId}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsEditingTelegram(true)}
                    className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition-colors"
                    style={{ ...typography.caption, fontWeight: 600 }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      const nextSettings = {
                        ...settings,
                        telegramNotifications: false,
                        telegramChannelName: "",
                        telegramChatId: "",
                        telegramBotToken: "",
                      };
                      setSettings(nextSettings);
                      void persistAlertSettings(nextSettings);
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Dynamic Alert Coverage Toggles */}
              <div className="grid gap-2 pl-14 mt-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Alert Subscriptions:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CompactSwitch
                    label="Failure Alerts"
                    description="Notify on unhealthy states or deploy failures"
                    checked={settings.failureAlerts}
                    onChange={(next) => setSettings(s => ({ ...s, failureAlerts: next }))}
                  />
                  {isDatabaseProject && (
                    <CompactSwitch
                      label="Backup Alerts"
                      description="Notify on database backup start/fail"
                      checked={settings.backupAlerts}
                      onChange={(next) => setSettings(s => ({ ...s, backupAlerts: next }))}
                    />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <ToggleRow
                title="Telegram notifications"
                description="Receive project updates directly in Telegram."
                checked={settings.telegramNotifications}
                onChange={(next) => {
                  setSettings((current) => ({
                    ...current,
                    telegramNotifications: next,
                  }));
                  if (next) {
                    setIsEditingTelegram(true);
                  }
                }}
              />

              {settings.telegramNotifications && isEditingTelegram && (
                <div 
                  className="grid gap-3 p-4 animate-in fade-in slide-in-from-top-2 duration-300"
                  style={{
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
                  }}
                >
                  <div className="grid gap-4">
                    <div className="grid gap-1.5">
                      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                        Alert Name
                      </span>
                      <input
                        value={settings.telegramChannelName}
                        onChange={(e) => setSettings(s => ({ ...s, telegramChannelName: e.target.value }))}
                        placeholder="Telegram Alert 1"
                        style={inputStyle}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                          Chat ID
                        </span>
                        <input
                          value={settings.telegramChatId}
                          onChange={(e) => setSettings(s => ({ ...s, telegramChatId: e.target.value }))}
                          placeholder="-100..."
                          style={inputStyle}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                          Bot Token
                        </span>
                        <input
                          value={settings.telegramBotToken}
                          onChange={(e) => setSettings(s => ({ ...s, telegramBotToken: e.target.value }))}
                          placeholder="7123..."
                          style={inputStyle}
                          type="password"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {settings.gmailNotifications && !isEditingGmail ? (
            <div
              className="flex flex-col gap-3 p-4"
              style={{
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div
                    className="w-10 h-10 rounded-xl grid place-items-center"
                    style={{ background: "color-mix(in srgb, var(--dashboard-accent) 15%, transparent)", color: "var(--dashboard-accent)" }}
                  >
                    <Mail size={20} />
                  </div>
                  <div className="grid gap-0.5">
                    <div style={{ ...typography.bodyStrong }}>Gmail Alerts</div>
                    <div style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      {settings.gmailAddress || "No address configured"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsEditingGmail(true)}
                    className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition-colors"
                    style={{ ...typography.caption, fontWeight: 600 }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      const nextSettings = {
                        ...settings,
                        gmailNotifications: false,
                        gmailAddress: "",
                      };
                      setSettings(nextSettings);
                      void persistAlertSettings(nextSettings);
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Dynamic Alert Coverage Toggles */}
              <div className="grid gap-2 pl-14 mt-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Alert Subscriptions:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CompactSwitch
                    label="Failure Alerts"
                    description="Notify on unhealthy states or deploy failures"
                    checked={settings.failureAlerts}
                    onChange={(next) => setSettings(s => ({ ...s, failureAlerts: next }))}
                  />
                  {isDatabaseProject && (
                    <CompactSwitch
                      label="Backup Alerts"
                      description="Notify on database backup start/fail"
                      checked={settings.backupAlerts}
                      onChange={(next) => setSettings(s => ({ ...s, backupAlerts: next }))}
                    />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <ToggleRow
                title="Gmail notifications"
                description="Receive project updates in a Gmail inbox."
                checked={settings.gmailNotifications}
                onChange={(next) => {
                  setSettings((current) => ({
                    ...current,
                    gmailNotifications: next,
                  }));
                  if (next) {
                    setIsEditingGmail(true);
                  }
                }}
              />

                {settings.gmailNotifications && isEditingGmail ? (
                  <div
                    className="grid gap-3 p-4 animate-in fade-in slide-in-from-top-2 duration-300"
                    style={{
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
                    }}
                  >
                    <div className="grid gap-1.5">
                      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                        Gmail address
                      </span>
                      <input
                        value={settings.gmailAddress}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            gmailAddress: event.target.value,
                          }))
                        }
                        placeholder="name@gmail.com"
                        style={inputStyle}
                        type="email"
                      />
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>

        <div
          className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-4"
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
            {clusterProject ? (
              <>
                <DetailField label="Engine" value={clusterProject.engine || "Database cluster"} />
                <DetailField label="Version" value={clusterProject.version || "Pending"} />
                <DetailField label="Status" value={clusterProject.status || "Unknown"} />
                <DetailField label="Namespace" value={clusterProject.namespace || "Pending"} />
                <DetailField label="Release" value={clusterProject.releaseName || "Pending"} />
                <DetailField label="Storage" value={clusterProject.storage || "Pending"} />
              </>
            ) : null}
          </div>
        </div>
      </WorkspaceSurface>


      {activeDatabaseDeploymentId ? (
        <DatabaseBackupSettingsPanel deploymentId={activeDatabaseDeploymentId} />
      ) : null}

      {activeClusterDeploymentId ? (
        <DatabaseBackupSettingsPanel
          deploymentId={activeClusterDeploymentId}
          targetType="CLUSTER"
        />
      ) : null}
    </div>
  );
}
