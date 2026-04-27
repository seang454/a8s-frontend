"use client";

import { useEffect, useState } from "react";
import { Mail, MessageCircleMore, Sparkles } from "lucide-react";
import type { AlertConfigRow } from "@/components/settings/settings-sections/SettingsShared";
import {
  AlertChannelCard,
  AlertConfigCard,
  EmptyChannelState,
  SettingSection,
  createGoogleAlertRow,
  createTelegramAlertRow,
  getAlertDraftStorageKey,
  radius,
} from "@/components/settings/settings-sections/SettingsShared";

type AlertSettingsSectionProps = {
  baseUserId: string;
  projectOptions: string[];
};

export function AlertSettingsSection({
  baseUserId,
  projectOptions,
}: AlertSettingsSectionProps) {
  const [googleAlerts, setGoogleAlerts] = useState<AlertConfigRow[]>([]);
  const [telegramAlerts, setTelegramAlerts] = useState<AlertConfigRow[]>([]);
  const [isAlertEditing, setIsAlertEditing] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const savedDraft = window.localStorage.getItem(
      getAlertDraftStorageKey(baseUserId),
    );
    const restoreFrame = window.requestAnimationFrame(() => {
      if (!savedDraft) {
        setGoogleAlerts([]);
        setTelegramAlerts([]);
        setIsAlertEditing(true);
        return;
      }

      try {
        const parsedDraft = JSON.parse(savedDraft) as {
          googleAlerts?: AlertConfigRow[];
          telegramAlerts?: AlertConfigRow[];
        };

        setGoogleAlerts(Array.isArray(parsedDraft.googleAlerts) ? parsedDraft.googleAlerts : []);
        setTelegramAlerts(
          Array.isArray(parsedDraft.telegramAlerts) ? parsedDraft.telegramAlerts : [],
        );
        setIsAlertEditing(false);
      } catch {
        window.localStorage.removeItem(getAlertDraftStorageKey(baseUserId));
        setGoogleAlerts([]);
        setTelegramAlerts([]);
        setIsAlertEditing(true);
      }
    });

    return () => {
      window.cancelAnimationFrame(restoreFrame);
    };
  }, [baseUserId]);

  return (
    <SettingSection
      title="Alert Setting"
      description="Configure as many alert rows as you need. Keep each channel simple with a name, credential, and project target."
    >
      <div
        className="inline-flex items-center gap-2 min-h-8.5 type-body-sm"
        style={{
          padding: "0 12px",
          borderRadius: radius.pill,
          border: "1px solid var(--dashboard-border)",
          background:
            "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
          color: "var(--dashboard-muted-strong)",
          width: "fit-content",
        }}
      >
        <Sparkles size={14} color="var(--dashboard-accent)" />
        Current user: {baseUserId}
      </div>

      <div className="grid gap-4.5 items-start">
        <AlertChannelCard
          title="Google"
          icon={Mail}
          isEditable={isAlertEditing}
          onAdd={() => {
            setGoogleAlerts((current) => [
              ...current,
              createGoogleAlertRow(baseUserId, "", current.length + 1),
            ]);
          }}
        >
          {googleAlerts.length === 0 ? (
            <EmptyChannelState
              channel="Google"
              disabled={!isAlertEditing}
              onAdd={() => {
                setGoogleAlerts([createGoogleAlertRow(baseUserId, "", 1)]);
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
                  setGoogleAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id ? { ...item, name: value } : item,
                    ),
                  );
                }}
                onCredentialChange={(value) => {
                  setGoogleAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id ? { ...item, credential: value } : item,
                    ),
                  );
                }}
                onProjectChange={(value) => {
                  setGoogleAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id ? { ...item, project: value } : item,
                    ),
                  );
                }}
                onDelete={() => {
                  setGoogleAlerts((current) =>
                    current.filter((item) => item.id !== alert.id),
                  );
                }}
              />
            ))
          )}
        </AlertChannelCard>

        <AlertChannelCard
          title="Telegram"
          icon={MessageCircleMore}
          isEditable={isAlertEditing}
          onAdd={() => {
            setTelegramAlerts((current) => [
              ...current,
              createTelegramAlertRow(baseUserId, "", current.length + 1),
            ]);
          }}
        >
          {telegramAlerts.length === 0 ? (
            <EmptyChannelState
              channel="Telegram"
              disabled={!isAlertEditing}
              onAdd={() => {
                setTelegramAlerts([createTelegramAlertRow(baseUserId, "", 1)]);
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
                  setTelegramAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id ? { ...item, name: value } : item,
                    ),
                  );
                }}
                onCredentialChange={(value) => {
                  setTelegramAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id ? { ...item, credential: value } : item,
                    ),
                  );
                }}
                onSecondaryCredentialChange={(value) => {
                  setTelegramAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id
                        ? { ...item, secondaryCredential: value }
                        : item,
                    ),
                  );
                }}
                onProjectChange={(value) => {
                  setTelegramAlerts((current) =>
                    current.map((item) =>
                      item.id === alert.id ? { ...item, project: value } : item,
                    ),
                  );
                }}
                onDelete={() => {
                  setTelegramAlerts((current) =>
                    current.filter((item) => item.id !== alert.id),
                  );
                }}
              />
            ))
          )}
        </AlertChannelCard>
      </div>

      <div className="flex justify-end">
        <div className="grid gap-2.5 w-[min(100%,320px)]">
          <button
            className="min-h-10.5 inline-flex items-center justify-center cursor-pointer type-button"
            type="button"
            onClick={() => {
              if (!isAlertEditing) {
                setIsAlertEditing(true);
                return;
              }

              const nextDraft = {
                googleAlerts,
                telegramAlerts,
                savedAt: new Date().toISOString(),
              };

              window.localStorage.setItem(
                getAlertDraftStorageKey(baseUserId),
                JSON.stringify(nextDraft),
              );
              setIsAlertEditing(false);
            }}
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
