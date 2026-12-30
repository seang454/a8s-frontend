"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DatabaseBackupSettingsPanel } from "@/components/projects/DatabaseBackupSettingsPanel";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { PROJECT_ALERTS_READY } from "@/lib/alerts-client";
import { fetchAlertSettings, updateProjectAlertConfig } from "@/store/slices/alerts-slice";
import {
  updateClusterSettings,
  updateDatabaseDeploymentSettings,
  updateLiveProjectSettings,
} from "@/lib/live-project-client";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";
import { SINGLE_DATABASE_TOOLS_READY } from "@/lib/single-database";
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
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  SettingsList,
  SettingsRow,
  SettingsSection,
} from "@/components/ui/settings-section";
import { Switch } from "@/components/ui/switch";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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

export function ProjectSettingsSection({
  projectId,
  projectName,
  databaseDeployments,
  clusterProject,
  monolithDetail,
  microserviceProject,
  onSettingsSaved,
}: {
  projectId: string;
  projectName: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  clusterProject: ClusterConfigRecord | null;
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
  onSettingsSaved?: () => void;
}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const { projectConfigs } = useAppSelector(state => state.alerts);
  const currentConfig = projectConfigs.find(p => p.projectId === projectId || p.projectName === projectName);

  const feedbackToastIdRef = useRef<string | number | null>(null);
  const lastLoadedKeyRef = useRef<string | null>(null);
  const [settings, setSettings] = useState<ProjectSettingsState>(defaultSettings);
  const [isEditingTelegram, setIsEditingTelegram] = useState(false);
  const [isEditingGmail, setIsEditingGmail] = useState(false);
  const activeDatabaseDeploymentId = databaseDeployments[0]?.id ?? null;
  const activeClusterDeploymentId = clusterProject?.clusterId ?? null;

  useEffect(() => {
    if (PROJECT_ALERTS_READY) dispatch(fetchAlertSettings());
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

    // Build a fingerprint of the actual server values to detect real changes.
    // If the fingerprint matches what we last loaded, skip — this prevents
    // a stale re-fetch from overriding settings the user just saved.
    let newKey: string;
    let newValues: Partial<ProjectSettingsState>;

    if (projectDetail) {
      newKey = [
        projectDetail.alias ?? "",
        projectDetail.operatorNote ?? "",
        String(projectDetail.failureAlerts ?? true),
        String(projectDetail.maintenanceMode ?? false),
        String(projectDetail.protectFromDelete ?? false),
      ].join("|");
      newValues = {
        alias: projectDetail.alias || "",
        note: projectDetail.operatorNote || "",
        failureAlerts: projectDetail.failureAlerts ?? true,
        maintenanceMode: projectDetail.maintenanceMode ?? false,
        protectFromDelete: projectDetail.protectFromDelete ?? false,
      };
    } else if (clusterProject) {
      newKey = [
        clusterProject.alias ?? "",
        clusterProject.operatorNote ?? "",
        String(clusterProject.failureAlerts ?? true),
        String(clusterProject.maintenanceMode ?? false),
        String(clusterProject.protectFromDelete ?? false),
      ].join("|");
      newValues = {
        alias: clusterProject.alias || "",
        note: clusterProject.operatorNote || "",
        failureAlerts: clusterProject.failureAlerts ?? true,
        maintenanceMode: clusterProject.maintenanceMode ?? false,
        protectFromDelete: clusterProject.protectFromDelete ?? false,
      };
    } else {
      const databaseDeployment = databaseDeployments[0];
      if (!databaseDeployment) return;
      newKey = [
        databaseDeployment.alias ?? "",
        databaseDeployment.operatorNote ?? "",
        String(databaseDeployment.failureAlerts ?? true),
        String(databaseDeployment.maintenanceMode ?? false),
        String(databaseDeployment.protectFromDelete ?? false),
      ].join("|");
      newValues = {
        alias: databaseDeployment.alias || "",
        note: databaseDeployment.operatorNote || "",
        failureAlerts: databaseDeployment.failureAlerts ?? true,
        maintenanceMode: databaseDeployment.maintenanceMode ?? false,
        protectFromDelete: databaseDeployment.protectFromDelete ?? false,
      };
    }

    // Only update state when the server data actually changed value
    if (newKey === lastLoadedKeyRef.current) return;
    lastLoadedKeyRef.current = newKey;
    setSettings((prev) => ({ ...prev, ...newValues }));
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

      if (PROJECT_ALERTS_READY) try {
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
            ? translateNow("Project settings saved, but alert channel sync failed: {0}", [alertError.message])
            : translateNow("Project settings saved, but alert channel sync failed.")
        );
      }

      if (clusterProject?.namespace) {
        void dispatch(loadClusterDeployments(true, clusterProject.namespace));
        onSettingsSaved?.();
      } else if (activeDatabaseDeploymentId) {
        void dispatch(loadDatabaseDeployments(true));
        onSettingsSaved?.();
      }
      // Update the fingerprint so the useEffect guard recognises the new saved
      // values and won't block the next legitimate server-side data update.
      lastLoadedKeyRef.current = [
        nextSettings.alias,
        nextSettings.note,
        String(nextSettings.failureAlerts),
        String(nextSettings.maintenanceMode),
        String(nextSettings.protectFromDelete),
      ].join("|");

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

  const canSaveSettings = SINGLE_DATABASE_TOOLS_READY || !activeDatabaseDeploymentId || Boolean(clusterProject);

  if (!hasProjectData) {
    return (
      <EmptySection
        title={t("No settings available")}
        body="This project does not have editable settings yet."
      />
    );
  }

  function removeChannel(key: string) {
    const nextSettings =
      key === "telegram"
        ? {
            ...settings,
            telegramNotifications: false,
            telegramChannelName: "",
            telegramChatId: "",
            telegramBotToken: "",
          }
        : { ...settings, gmailNotifications: false, gmailAddress: "" };
    setSettings(nextSettings);
    void persistAlertSettings(nextSettings);
  }

  const patch = (next: Partial<ProjectSettingsState>) =>
    setSettings((current) => ({ ...current, ...next }));
  const hasChannel = settings.telegramNotifications || settings.gmailNotifications;

  const channels = [
    {
      key: "telegram",
      title: settings.telegramChannelName || t("Telegram notifications"),
      idle: t("Receive project updates directly in Telegram."),
      detail: settings.telegramChatId,
      enabled: settings.telegramNotifications,
      editing: isEditingTelegram,
      setEditing: setIsEditingTelegram,
      toggle: (next: boolean) => patch({ telegramNotifications: next }),
      fields: (
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Field label={t("Alert Name")} htmlFor="project-telegram-name" className="sm:col-span-2">
            <input
              id="project-telegram-name"
              className="a8s-form-input"
              value={settings.telegramChannelName}
              onChange={(event) => patch({ telegramChannelName: event.target.value })}
              placeholder="Telegram Alert 1"
            />
          </Field>
          <Field label="Chat ID" htmlFor="project-telegram-chat">
            <input
              id="project-telegram-chat"
              className="a8s-form-input"
              value={settings.telegramChatId}
              onChange={(event) => patch({ telegramChatId: event.target.value })}
              placeholder="-100..."
            />
          </Field>
          <Field label={t("Bot Token (Optional)")} htmlFor="project-telegram-token">
            <input
              id="project-telegram-token"
              className="a8s-form-input"
              type="password"
              value={settings.telegramBotToken}
              onChange={(event) => patch({ telegramBotToken: event.target.value })}
              placeholder={t("Leave empty to use system bot")}
            />
          </Field>
        </div>
      ),
    },
    {
      key: "gmail",
      title: t("Gmail notifications"),
      idle: t("Receive project updates in a Gmail inbox."),
      detail: settings.gmailAddress || t("No address configured"),
      enabled: settings.gmailNotifications,
      editing: isEditingGmail,
      setEditing: setIsEditingGmail,
      toggle: (next: boolean) => patch({ gmailNotifications: next }),
      fields: (
        <Field label={t("Gmail address")} htmlFor="project-gmail-address" className="max-w-md">
          <input
            id="project-gmail-address"
            className="a8s-form-input"
            type="email"
            value={settings.gmailAddress}
            onChange={(event) => patch({ gmailAddress: event.target.value })}
            placeholder="name@gmail.com"
          />
        </Field>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title={t("Project settings")}
        description={t(PROJECT_ALERTS_READY ? "Name, safeguards and alerts for {0}." : "Name and safeguards for {0}.", [settings.alias || projectName])}
        actions={
          canSaveSettings ? <>
            <button
              type="button"
              onClick={handleReset}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Reset")}
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="a8s-btn-primary h-9 px-4 text-[13px]"
            >
              {t("Save Settings")}
            </button>
          </> : null
        }
      />

      <SettingsList>
        {canSaveSettings ? <>
        <SettingsSection
          title={t("General")}
          description={t("Shown to operators across the workspace.")}
        >
          <div className="grid grid-cols-1 gap-4">
            <Field label={t("Display alias")} htmlFor="project-alias" className="max-w-md">
              <input
                id="project-alias"
                className="a8s-form-input"
                value={settings.alias}
                onChange={(event) => patch({ alias: event.target.value })}
                placeholder={projectName}
              />
            </Field>
            <Field label={t("Operator note")} htmlFor="project-note">
              <textarea
                id="project-note"
                className="a8s-form-input min-h-24 resize-y"
                rows={3}
                value={settings.note}
                onChange={(event) => patch({ note: event.target.value })}
                placeholder={t("Add rollout notes, escalation context, or runtime warnings...")}
              />
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection title={t("Safeguards")}>
          <SettingsRow
            title={t("Maintenance mode")}
            description={t("Mark this project as being under active maintenance.")}
            control={
              <Switch
                aria-label={t("Maintenance mode")}
                checked={settings.maintenanceMode}
                onCheckedChange={(next) => patch({ maintenanceMode: next })}
              />
            }
          />
          <SettingsRow
            title={t("Protect from delete")}
            description={t("Require an extra confirmation before destructive actions.")}
            control={
              <Switch
                aria-label={t("Protect from delete")}
                checked={settings.protectFromDelete}
                onCheckedChange={(next) => patch({ protectFromDelete: next })}
              />
            }
          />
        </SettingsSection>

        </> : null}

        {PROJECT_ALERTS_READY && canSaveSettings ? <SettingsSection
          title={t("Notifications & Alerts")}
          description={t("These channels override your workspace defaults for this project.")}
        >
          {channels.map((channel) => (
            <SettingsRow
              key={channel.key}
              title={channel.title}
              description={channel.enabled && !channel.editing ? channel.detail : channel.idle}
              control={
                channel.enabled && !channel.editing ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => channel.setEditing(true)}
                      className="a8s-btn-glass h-9 px-4 text-[13px]"
                    >
                      {t("Edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeChannel(channel.key)}
                      className="a8s-btn-danger h-9 px-4 text-[13px]"
                    >
                      {t("Remove")}
                    </button>
                  </div>
                ) : (
                  <Switch
                    aria-label={channel.title}
                    checked={channel.enabled}
                    onCheckedChange={(next) => {
                      channel.toggle(next);
                      if (next) channel.setEditing(true);
                    }}
                  />
                )
              }
            >
              {channel.enabled && channel.editing ? channel.fields : null}
            </SettingsRow>
          ))}
          {hasChannel ? (
            <>
              <SettingsRow
                title={t("Failure Alerts")}
                description={t("Notify on unhealthy states or deploy failures")}
                control={
                  <Switch
                    aria-label={t("Failure Alerts")}
                    checked={settings.failureAlerts}
                    onCheckedChange={(next) => patch({ failureAlerts: next })}
                  />
                }
              />
              {isDatabaseProject ? (
                <SettingsRow
                  title={t("Backup Alerts")}
                  description={t("Notify on database backup start/fail")}
                  control={
                    <Switch
                      aria-label={t("Backup Alerts")}
                      checked={settings.backupAlerts}
                      onCheckedChange={(next) => patch({ backupAlerts: next })}
                    />
                  }
                />
              ) : null}
            </>
          ) : null}
        </SettingsSection> : null}

        <SettingsSection
          title={t("Runtime details")}
          description={t("Current deployment metadata for this project.")}
        >
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            <DetailField label={t("Project ID")} value={projectId} fullWidth monospace />
            {databaseDeployments.length > 0 ? (
              <>
                <DetailField label="Engine" value={databaseDeployments[0].engine} />
                <DetailField label={t("Version")} value={databaseDeployments[0].version} />
                <DetailField label={t("Storage")} value={databaseDeployments[0].storageSize} />
                <DetailField label="Namespace" value={databaseDeployments[0].namespace} />
              </>
            ) : null}
            {monolithDetail ? (
              <>
                <DetailField label="Framework" value={monolithDetail.project.framework || "Pending"} />
                <DetailField label="Branch" value={monolithDetail.project.branch || "main"} />
                <DetailField label={t("Auto Deploy")} value={monolithDetail.project.autoDeployEnabled ? "Enabled" : "Disabled"} />
                <DetailField label="Trigger" value={monolithDetail.project.autoDeployTrigger} />
              </>
            ) : null}
            {microserviceProject ? (
              <>
                <DetailField label="Services" value={String(microserviceProject.services.length)} />
                <DetailField label="Branch" value={microserviceProject.branch || "main"} />
                <DetailField label={t("Auto Deploy")} value={microserviceProject.autoDeployEnabled ? "Enabled" : "Disabled"} />
                <DetailField label="Namespace" value={microserviceProject.readiness?.namespace || microserviceProject.workspaceNamespace || "Pending"} />
              </>
            ) : null}
            {clusterProject ? (
              <>
                <DetailField label="Engine" value={clusterProject.engine || "Database cluster"} />
                <DetailField label={t("Version")} value={clusterProject.version || "Pending"} />
                <DetailField label={t("Status")} value={clusterProject.status || "Unknown"} />
                <DetailField label="Namespace" value={clusterProject.namespace || "Pending"} />
                <DetailField label="Release" value={clusterProject.releaseName || "Pending"} />
                <DetailField label={t("Storage")} value={clusterProject.storage || "Pending"} />
              </>
            ) : null}
          </div>
        </SettingsSection>
      </SettingsList>

      {activeDatabaseDeploymentId && SINGLE_DATABASE_TOOLS_READY ? (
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
