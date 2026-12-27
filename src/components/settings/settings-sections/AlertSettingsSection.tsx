"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import { SettingsRow, SettingsSection } from "@/components/ui/settings-section";
import { Switch } from "@/components/ui/switch";

import { useEffect, useState, useMemo } from "react";
import {
  type AlertConfigRow,
  AlertChannelRow,
  createGoogleAlertRow,
  createTelegramAlertRow,
} from "@/components/settings/settings-sections/SettingsShared";
import {
  type AlertChannel,
  type ProjectAlertConfig,
  type UserAlertConfig,
} from "@/lib/alerts-client";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  fetchAlertSettings,
  updateProjectAlertConfig,
  updateUserAlertConfig,
} from "@/store/slices/alerts-slice";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type AlertSettingsSectionProps = {
  baseUserId: string;
  projectOptions: string[];
};

export function AlertSettingsSection({
  baseUserId,
  projectOptions,
}: AlertSettingsSectionProps) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const { channels, projectConfigs, userConfig } = useAppSelector((state) => state.alerts);
  const [selectedProjectForModal, setSelectedProjectForModal] = useState<string | null>(null);

  // Deriving data from Redux (Source of Truth when NOT editing)
  const syncedGoogle = useMemo(() => 
    channels
      .filter((c: AlertChannel) => c.type === "GOOGLE")
      .map((c: AlertChannel) => ({
        id: c.id!,
        userId: baseUserId,
        name: c.name,
        credential: c.credential,
        secondaryCredential: c.secondaryCredential,
        project: c.targetProject || "",
      })),
    [channels, baseUserId]
  );

  const syncedTelegram = useMemo(() => 
    channels
      .filter((c: AlertChannel) => c.type === "TELEGRAM")
      .map((c: AlertChannel) => ({
        id: c.id!,
        userId: baseUserId,
        name: c.name,
        credential: c.credential,
        secondaryCredential: c.secondaryCredential,
        project: c.targetProject || "",
      })),
    [channels, baseUserId]
  );

  // Local state only used when editing
  const [localGoogle, setLocalGoogle] = useState<AlertConfigRow[] | null>(null);
  const [localTelegram, setLocalTelegram] = useState<AlertConfigRow[] | null>(null);
  const [isAlertEditing, setIsAlertEditing] = useState(false);

  // Compute final display data
  const googleAlerts = isAlertEditing ? (localGoogle ?? syncedGoogle) : syncedGoogle;
  const telegramAlerts = isAlertEditing ? (localTelegram ?? syncedTelegram) : syncedTelegram;
  useEffect(() => {
    dispatch(fetchAlertSettings());
  }, [dispatch]);

  const startEditing = () => {
    if (!isAlertEditing) {
      setLocalGoogle(syncedGoogle);
      setLocalTelegram(syncedTelegram);
      setIsAlertEditing(true);
    }
  };

  const handleSave = async () => {
    if (!isAlertEditing) {
      startEditing();
      return;
    }

    try {
      const allCurrentLocal = [...(localGoogle ?? syncedGoogle), ...(localTelegram ?? syncedTelegram)];
      
      // 1. Identify deletions (present in Redux but not in local state)
      const toDelete = channels.filter(
        (c) => !allCurrentLocal.some((local) => local.id === c.id)
      );

      // 2. Identify creations (present in local state but have no real ID or a temporary one)
      const toCreate = allCurrentLocal.filter(
        (local) => !channels.some((c) => c.id === local.id)
      );
      const toUpdate = allCurrentLocal.filter((local) => {
        const existing = channels.find((c) => c.id === local.id);
        return Boolean(
          existing &&
            (existing.name !== local.name ||
              existing.credential !== local.credential ||
              (existing.secondaryCredential || "") !== (local.secondaryCredential || "") ||
              (existing.targetProject || "") !== (local.project || ""))
        );
      });

      const { alertsClient } = await import("@/lib/alerts-client");

      // Perform deletions
      await Promise.all(
        toDelete.map((c) => alertsClient.deleteChannel(c.id!))
      );

      // Perform creations
      await Promise.all(
        toCreate.map((local) =>
          alertsClient.createChannel({
            name: local.name,
            type: (localGoogle ?? syncedGoogle).some((g) => g.id === local.id) ? "GOOGLE" : "TELEGRAM",
            credential: local.credential,
            secondaryCredential: (local as AlertConfigRow).secondaryCredential,
            targetProject: local.project,
          })
        )
      );

      await Promise.all(
        toUpdate.map((local) => {
          const type = (localGoogle ?? syncedGoogle).some((g) => g.id === local.id) ? "GOOGLE" : "TELEGRAM";
          return alertsClient.updateChannel(local.id, {
            name: local.name,
            type,
            credential: local.credential,
            secondaryCredential: local.secondaryCredential,
            targetProject: local.project,
          });
        })
      );

      toast.success(translateNow("Settings saved successfully"));
      setIsAlertEditing(false);
      setLocalGoogle(null);
      setLocalTelegram(null);
      dispatch(fetchAlertSettings());
    } catch (error) {
      console.error("Failed to save alert settings", error);
      toast.error(translateNow("Failed to save settings"));
    }
  };

  const handleToggleProject = async (
    id: string,
    field: keyof ProjectAlertConfig,
    value: boolean,
  ) => {
    try {
      await dispatch(
        updateProjectAlertConfig({ id, updates: { [field]: value } }),
      ).unwrap();
    } catch {
      toast.error(translateNow("Failed to update project notification settings"));
    }
  };

  const handleToggleGlobal = async (
    field: keyof UserAlertConfig,
    value: boolean,
  ) => {
    try {
      if (!userConfig) return;
      await dispatch(
        updateUserAlertConfig({ [field]: value }),
      ).unwrap();
    } catch {
      toast.error(translateNow("Failed to update global notification settings"));
    }
  };

  const stopEditing = () => {
    setIsAlertEditing(false);
    setLocalGoogle(null);
    setLocalTelegram(null);
  };

  const groups = [
    {
      key: "google",
      title: t("Email"),
      description: t("Sent through a Google account."),
      empty: t("No email alerts yet."),
      addLabel: t("Add email alert"),
      alerts: googleAlerts,
      synced: syncedGoogle,
      setLocal: setLocalGoogle,
      createRow: createGoogleAlertRow,
      credentialLabel: "Email or app credential",
      secondaryCredentialLabel: undefined,
    },
    {
      key: "telegram",
      title: "Telegram",
      description: t("Sent by your bot to a chat or group."),
      empty: t("No Telegram alerts yet."),
      addLabel: t("Add Telegram alert"),
      alerts: telegramAlerts,
      synced: syncedTelegram,
      setLocal: setLocalTelegram,
      createRow: createTelegramAlertRow,
      credentialLabel: "Chat ID",
      secondaryCredentialLabel: "Bot token",
    },
  ];

  const hasAlerts = googleAlerts.length > 0 || telegramAlerts.length > 0;

  return (
    <>
      <SettingsSection
        title={t("Alert channels")}
        description={t("Where A8S sends you news about backups, scans and deployments.")}
        actions={
          isAlertEditing ? (
            <>
              <button
                type="button"
                onClick={() => void handleSave()}
                className="a8s-btn-primary h-9 px-4 text-[13px]"
              >
                {t("Save")}
              </button>
              <button
                type="button"
                onClick={stopEditing}
                className="a8s-btn-glass h-9 px-4 text-[13px]"
              >
                {t("Cancel")}
              </button>
            </>
          ) : hasAlerts ? (
            <button
              type="button"
              onClick={() => void handleSave()}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Edit")}
            </button>
          ) : null
        }
      >
        {groups.map((group) => (
          <SettingsRow
            key={group.key}
            title={group.title}
            description={group.alerts.length === 0 ? group.empty : group.description}
            control={
              <button
                type="button"
                aria-label={group.addLabel}
                onClick={() => {
                  // Enter edit mode first: it copies the saved rows, and the new
                  // row has to land on top of that copy.
                  startEditing();
                  group.setLocal([
                    ...group.alerts,
                    group.createRow(baseUserId, "", group.alerts.length + 1),
                  ]);
                }}
                className="a8s-btn-glass h-9 px-3.5 text-[13px]"
              >
                <Plus size={14} />
                {t("Add")}
              </button>
            }
          >
            {group.alerts.length > 0 ? (
              <ul className="m-0 list-none p-0">
                {group.alerts.map((alert) => (
                  <AlertChannelRow
                    key={alert.id}
                    alert={alert}
                    projectOptions={projectOptions}
                    isEditable={isAlertEditing}
                    credentialLabel={group.credentialLabel}
                    secondaryCredentialLabel={group.secondaryCredentialLabel}
                    onChange={(patch) =>
                      group.setLocal((current) =>
                        (current ?? group.synced).map((item) =>
                          item.id === alert.id ? { ...item, ...patch } : item,
                        ),
                      )
                    }
                    onDelete={() => {
                      group.setLocal((current) =>
                        (current ?? group.synced).filter((item) => item.id !== alert.id),
                      );
                    }}
                    onOpenSettings={() =>
                      setSelectedProjectForModal(alert.project || "WORKSPACE_GLOBAL")
                    }
                  />
                ))}
              </ul>
            ) : null}
          </SettingsRow>
        ))}
      </SettingsSection>

      {selectedProjectForModal && (
        <ViewportPortal>
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
            onClick={() => setSelectedProjectForModal(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="alert-triggers-title"
              className="a8s-glass-panel grid w-full max-w-md gap-5 rounded-2xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="grid grid-cols-1 gap-0.5">
                  <h3 id="alert-triggers-title" className="m-0 text-base font-semibold text-content">
                    {t("Alert triggers")}
                  </h3>
                  <p className="m-0 text-[13px] text-muted">
                    {selectedProjectForModal === "WORKSPACE_GLOBAL"
                      ? t("All projects")
                      : selectedProjectForModal}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={t("Close")}
                  onClick={() => setSelectedProjectForModal(null)}
                  className="a8s-form-close-btn"
                >
                  <X size={16} />
                </button>
              </div>

              <div>
                {selectedProjectForModal === "WORKSPACE_GLOBAL" ? (
                  <SettingsRow
                    title={t("Security Scans (Global)")}
                    control={
                      <Switch
                        aria-label={t("Security Scans (Global)")}
                        checked={Boolean(userConfig?.globalSecurityAlertsEnabled)}
                        onCheckedChange={(checked) =>
                          void handleToggleGlobal("globalSecurityAlertsEnabled", checked)
                        }
                      />
                    }
                  />
                ) : (() => {
                  // find the config for this project
                  const config = projectConfigs.find((c) => c.projectName === selectedProjectForModal || c.projectId === selectedProjectForModal) || {
                    projectId: selectedProjectForModal,
                    projectName: selectedProjectForModal,
                    telegramEnabled: false,
                    emailEnabled: false,
                    backupAlertsEnabled: true,
                    securityAlertsEnabled: false,
                  };

                  return (
                    <>
                      <SettingsRow
                        title={t("Backups")}
                        control={
                          <Switch
                            aria-label={t("Backups")}
                            checked={Boolean(config.backupAlertsEnabled)}
                            onCheckedChange={(checked) =>
                              void handleToggleProject(
                                config.projectId || config.projectName!,
                                "backupAlertsEnabled",
                                checked,
                              )
                            }
                          />
                        }
                      />
                      <SettingsRow
                        title={t("Security Scans")}
                        control={
                          <Switch
                            aria-label={t("Security Scans")}
                            checked={Boolean(config.securityAlertsEnabled)}
                            onCheckedChange={(checked) =>
                              void handleToggleProject(
                                config.projectId || config.projectName!,
                                "securityAlertsEnabled",
                                checked,
                              )
                            }
                          />
                        }
                      />
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </ViewportPortal>
      )}
    </>
  );
}
