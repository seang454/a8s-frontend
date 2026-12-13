"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";

import { useEffect, useState, useMemo } from "react";
import {
  type AlertConfigRow,
  AlertChannelCard,
  AlertConfigCard,
  EmptyChannelState,
  SettingSection,
  createGoogleAlertRow,
  createTelegramAlertRow,
} from "@/components/settings/settings-sections/SettingsShared";
import {
  type AlertChannel,
  type ProjectAlertConfig,
  type UserAlertConfig,
} from "@/lib/alerts-client";
import { toast } from "sonner";
import {
  Mail,
  MessageCircleMore,
  ToggleLeft,
  ToggleRight,
  X,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  fetchAlertSettings,
  updateProjectAlertConfig,
  updateUserAlertConfig,
} from "@/store/slices/alerts-slice";

type AlertSettingsSectionProps = {
  baseUserId: string;
  projectOptions: string[];
};

export function AlertSettingsSection({
  baseUserId,
  projectOptions,
}: AlertSettingsSectionProps) {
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

      toast.success("Settings saved successfully");
      setIsAlertEditing(false);
      setLocalGoogle(null);
      setLocalTelegram(null);
      dispatch(fetchAlertSettings());
    } catch (error) {
      console.error("Failed to save alert settings", error);
      toast.error("Failed to save settings");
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
      toast.error("Failed to update project notification settings");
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
      toast.error("Failed to update global notification settings");
    }
  };

  return (
    <>
    <SettingSection
      title="Alert Setting"
      description="Configure as many alert rows as you need. Keep each channel simple with a name, credential, and project target."
    >
      <div className="grid gap-4.5 items-start">
        <AlertChannelCard
          title="Google"
          icon={Mail}
          onAdd={() => {
            const current = localGoogle ?? syncedGoogle;
            setLocalGoogle([
              ...current,
              createGoogleAlertRow(baseUserId, "", current.length + 1),
            ]);
            startEditing();
          }}
        >
          {googleAlerts.length === 0 ? (
            <EmptyChannelState
              channel="Google"
              onAdd={() => {
                setLocalGoogle([createGoogleAlertRow(baseUserId, "", 1)]);
                startEditing();
              }}
            />
          ) : (
            googleAlerts.map((alert) => (
              <AlertConfigCard
                key={alert.id}
                name={alert.name}
                credential={alert.credential}
                project={alert.project}
                projectOptions={projectOptions}
                isEditable={isAlertEditing}
                credentialPlaceholder="Email or app credential"
                onNameChange={(value) => {
                  setLocalGoogle((current) =>
                    (current ?? syncedGoogle).map((item) =>
                      item.id === alert.id ? { ...item, name: value } : item,
                    ),
                  );
                }}
                onCredentialChange={(value) => {
                  setLocalGoogle((current) =>
                    (current ?? syncedGoogle).map((item) =>
                      item.id === alert.id
                        ? { ...item, credential: value }
                        : item,
                    ),
                  );
                }}
                onProjectChange={(value) => {
                  setLocalGoogle((current) =>
                    (current ?? syncedGoogle).map((item) =>
                      item.id === alert.id ? { ...item, project: value } : item,
                    ),
                  );
                }}
                onDelete={() => {
                  setLocalGoogle((current) =>
                    (current ?? syncedGoogle).filter((item) => item.id !== alert.id),
                  );
                  startEditing();
                }}
                onOpenSettings={() => setSelectedProjectForModal(alert.project || "WORKSPACE_GLOBAL")}
              />
            ))
          )}
        </AlertChannelCard>

        <AlertChannelCard
          title="Telegram"
          icon={MessageCircleMore}
          onAdd={() => {
            const current = localTelegram ?? syncedTelegram;
            setLocalTelegram([
              ...current,
              createTelegramAlertRow(baseUserId, "", current.length + 1),
            ]);
            startEditing();
          }}
        >
          {telegramAlerts.length === 0 ? (
            <EmptyChannelState
              channel="Telegram"
              onAdd={() => {
                setLocalTelegram([createTelegramAlertRow(baseUserId, "", 1)]);
                startEditing();
              }}
            />
          ) : (
            telegramAlerts.map((alert) => (
              <AlertConfigCard
                key={alert.id}
                name={alert.name}
                credential={alert.credential}
                secondaryCredential={alert.secondaryCredential ?? ""}
                project={alert.project}
                projectOptions={projectOptions}
                isEditable={isAlertEditing}
                credentialPlaceholder="Chat ID"
                secondaryCredentialPlaceholder="Bot token"
                onNameChange={(value) => {
                  setLocalTelegram((current) =>
                    (current ?? syncedTelegram).map((item) =>
                      item.id === alert.id ? { ...item, name: value } : item,
                    ),
                  );
                }}
                onCredentialChange={(value) => {
                  setLocalTelegram((current) =>
                    (current ?? syncedTelegram).map((item) =>
                      item.id === alert.id
                        ? { ...item, credential: value }
                        : item,
                    ),
                  );
                }}
                onSecondaryCredentialChange={(value) => {
                  setLocalTelegram((current) =>
                    (current ?? syncedTelegram).map((item) =>
                      item.id === alert.id
                        ? { ...item, secondaryCredential: value }
                        : item,
                    ),
                  );
                }}
                onProjectChange={(value) => {
                  setLocalTelegram((current) =>
                    (current ?? syncedTelegram).map((item) =>
                      item.id === alert.id ? { ...item, project: value } : item,
                    ),
                  );
                }}
                onDelete={() => {
                  setLocalTelegram((current) =>
                    (current ?? syncedTelegram).filter((item) => item.id !== alert.id),
                  );
                  startEditing();
                }}
                onOpenSettings={() => setSelectedProjectForModal(alert.project || "WORKSPACE_GLOBAL")}
              />
            ))
          )}
        </AlertChannelCard>

      </div>

      <div className="flex justify-end">
        <div className="grid gap-2.5 w-[min(100%,320px)]">
          <button
            className="a8s-btn-primary min-h-10.5 inline-flex items-center justify-center cursor-pointer type-button rounded-full"
            type="button"
            onClick={handleSave}
            style={{
              padding: "0 16px",
            }}
          >
            {isAlertEditing ? "Save" : "Edit"}
          </button>
        </div>
      </div>
    </SettingSection>

    {selectedProjectForModal && (
      <ViewportPortal>
      <div 
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 backdrop-blur-[6px] p-4"
        onClick={() => setSelectedProjectForModal(null)}
      >
        <div 
          className="relative overflow-hidden a8s-glass-panel w-full max-w-md p-6 grid gap-6 rounded-[26px]"
          onClick={(e) => e.stopPropagation()}
        >
          <FormGridBackdrop />
          <div className="relative z-10 flex items-center justify-between">
            <h3 className="type-body-strong m-0" style={{ fontSize: 20 }}>
              Alert Triggers for {selectedProjectForModal === "WORKSPACE_GLOBAL" ? "Workspace" : selectedProjectForModal}
            </h3>
            <button
              onClick={() => setSelectedProjectForModal(null)}
              className="a8s-form-close-btn w-8 h-8 flex items-center justify-center rounded-full cursor-pointer"
              style={{ color: "var(--dashboard-muted)" }}
            >
              <X size={18} />
            </button>
          </div>
          
          <div className="relative z-10 grid gap-3">
            {selectedProjectForModal === "WORKSPACE_GLOBAL" ? (
              <>
                <div
                  className="a8s-glass-subcard flex items-center justify-between p-3.5 rounded-[14px]"
                >
                  <span className="type-body-sm font-medium">Security Scans (Global)</span>
                  <button
                    onClick={() => handleToggleGlobal("globalSecurityAlertsEnabled", !userConfig?.globalSecurityAlertsEnabled)}
                    className="cursor-pointer bg-transparent border-none"
                  >
                    {userConfig?.globalSecurityAlertsEnabled ? (
                      <ToggleRight className="text-dashboard-accent" size={24} />
                    ) : (
                      <ToggleLeft className="text-dashboard-muted" size={24} />
                    )}
                  </button>
                </div>
              </>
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
                  <div
                    className="a8s-glass-subcard flex items-center justify-between p-3.5 rounded-[14px]"
                  >
                    <span className="type-body-sm font-medium">Backups</span>
                    <button
                      onClick={() =>
                        handleToggleProject(
                          config.projectId || config.projectName!,
                          "backupAlertsEnabled",
                          !config.backupAlertsEnabled,
                        )
                      }
                      className="cursor-pointer bg-transparent border-none"
                    >
                      {config.backupAlertsEnabled ? (
                        <ToggleRight className="text-dashboard-accent" size={24} />
                      ) : (
                        <ToggleLeft className="text-dashboard-muted" size={24} />
                      )}
                    </button>
                  </div>
                  <div
                    className="a8s-glass-subcard flex items-center justify-between p-3.5 rounded-[14px]"
                  >
                    <span className="type-body-sm font-medium">Security Scans</span>
                    <button
                      onClick={() =>
                        handleToggleProject(
                          config.projectId || config.projectName!,
                          "securityAlertsEnabled",
                          !config.securityAlertsEnabled,
                        )
                      }
                      className="cursor-pointer bg-transparent border-none"
                    >
                      {config.securityAlertsEnabled ? (
                        <ToggleRight className="text-dashboard-accent" size={24} />
                      ) : (
                        <ToggleLeft className="text-dashboard-muted" size={24} />
                      )}
                    </button>
                  </div>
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
