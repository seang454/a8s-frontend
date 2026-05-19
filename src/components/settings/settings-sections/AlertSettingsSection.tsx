"use client";

import { useEffect, useState, useMemo } from "react";
import {
  type AlertConfigRow,
  AlertChannelCard,
  AlertConfigCard,
  EmptyChannelState,
  SettingSection,
  createGoogleAlertRow,
  createTelegramAlertRow,
  radius,
} from "@/components/settings/settings-sections/SettingsShared";
import {
  type AlertChannel,
  type ProjectAlertConfig,
} from "@/lib/alerts-client";
import { toast } from "sonner";
import {
  FolderOpen,
  Mail,
  MessageCircleMore,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  fetchAlertSettings,
  updateProjectAlertConfig,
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
  const { channels, projectConfigs, loading, error } = useAppSelector((state) => state.alerts);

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
  const visibleProjectConfigs = useMemo<ProjectAlertConfig[]>(() => {
    if (projectConfigs.length > 0) {
      return projectConfigs;
    }

    return projectOptions.map((projectName) => ({
      projectId: null,
      projectName,
      telegramEnabled: false,
      emailEnabled: false,
      backupAlertsEnabled: true,
    }));
  }, [projectConfigs, projectOptions]);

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

  return (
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
              />
            ))
          )}
        </AlertChannelCard>

        <div
          className="grid gap-3"
          style={{
            marginTop: "12px",
            padding: "20px",
            borderRadius: radius.control,
            background:
              "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
            border: "1px solid var(--dashboard-border)",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="type-body-strong">Project Notifications Sync</h4>
            <span className="type-body-xs text-dashboard-muted">
              Real-time Project Toggles
            </span>
          </div>

          <div className="grid gap-2">
            {visibleProjectConfigs.map((config) => (
              <div
                key={config.projectId || config.projectName}
                className="flex items-center justify-between p-3.5"
                style={{
                  borderRadius: radius.control,
                  background:
                    "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg grid place-items-center"
                    style={{
                      background:
                        "color-mix(in srgb, var(--dashboard-accent) 15%, transparent)",
                      color: "var(--dashboard-accent)",
                    }}
                  >
                    <FolderOpen size={16} />
                  </div>
                  <span className="type-body-sm font-medium">
                    {config.projectName || "Unnamed Project"}
                  </span>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <span className="type-body-xs">Telegram</span>
                    <button
                      onClick={() =>
                        handleToggleProject(
                          config.projectId || config.projectName!,
                          "telegramEnabled",
                          !config.telegramEnabled,
                        )
                      }
                      className="cursor-pointer"
                    >
                      {config.telegramEnabled ? (
                        <ToggleRight
                          className="text-dashboard-accent"
                          size={24}
                        />
                      ) : (
                        <ToggleLeft
                          className="text-dashboard-muted"
                          size={24}
                        />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="type-body-xs">Backups</span>
                    <button
                      onClick={() =>
                        handleToggleProject(
                          config.projectId || config.projectName!,
                          "backupAlertsEnabled",
                          !config.backupAlertsEnabled,
                        )
                      }
                      className="cursor-pointer"
                    >
                      {config.backupAlertsEnabled ? (
                        <ToggleRight
                          className="text-dashboard-accent"
                          size={24}
                        />
                      ) : (
                        <ToggleLeft
                          className="text-dashboard-muted"
                          size={24}
                        />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {loading && visibleProjectConfigs.length === 0 && (
              <div className="py-4 text-center type-body-xs text-dashboard-muted">
                Loading project notification settings...
              </div>
            )}
            {!loading && error && visibleProjectConfigs.length === 0 && (
              <div className="py-4 text-center type-body-xs text-dashboard-muted">
                Could not load project notification settings.
              </div>
            )}
            {!loading && !error && visibleProjectConfigs.length === 0 && (
              <div className="py-4 text-center type-body-xs text-dashboard-muted">
                No deployed projects found yet.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <div className="grid gap-2.5 w-[min(100%,320px)]">
          <button
            className="min-h-10.5 inline-flex items-center justify-center cursor-pointer type-button"
            type="button"
            onClick={handleSave}
            style={{
              padding: "0 16px",
              borderRadius: radius.control,
              border: "none",
              background:
                "linear-gradient(135deg, var(--primary), var(--secondary))",
              color: "#ffffff",
            }}
          >
            {isAlertEditing ? "Save" : "Edit"}
          </button>
        </div>
      </div>
    </SettingSection>
  );
}
