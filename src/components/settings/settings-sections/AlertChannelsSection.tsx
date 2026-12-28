"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { AlertChannelForm } from "@/components/settings/settings-sections/AlertChannelForm";
import { SettingsRow, SettingsSection } from "@/components/ui/settings-section";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import {
  alertChannelsClient,
  type AlertChannel,
  type AlertChannelInput,
  type AlertChannelType,
} from "@/lib/alert-channels-client";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const GROUPS: { type: AlertChannelType; title: string; description: string; empty: string; add: string }[] = [
  {
    type: "TELEGRAM",
    title: "Telegram",
    description: "Sent by the A8S bot to a chat or group.",
    empty: "No Telegram alerts yet.",
    add: "Add Telegram alert",
  },
  {
    type: "EMAIL",
    title: "Email",
    description: "Sent by A8S to an email address.",
    empty: "No email alerts yet.",
    add: "Add email alert",
  },
];

function newChannel(type: AlertChannelType, destination: string): AlertChannelInput {
  return {
    type,
    name: "",
    destination,
    enabled: true,
    alertOnDisconnect: true,
    alertOnNodeUnhealthy: true,
    alertOnPodCrash: true,
    alertOnMetricThreshold: true,
    alertOnLifecycle: true,
    sendResolved: true,
  };
}

export function AlertChannelsSection({ defaultEmail }: { defaultEmail: string }) {
  const { t } = useDashboardI18n();
  const [channels, setChannels] = useState<AlertChannel[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** The id of the channel being edited, or the type of the one being added. */
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(
    () =>
      alertChannelsClient.list().then(
        (next) => {
          setChannels(next);
          setLoadError(null);
        },
        (error: Error) => setLoadError(error.message),
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const replace = (next: AlertChannel) =>
    setChannels((current) => (current ?? []).map((item) => (item.id === next.id ? next : item)));

  const add = async (input: AlertChannelInput) => {
    const saved = await alertChannelsClient.create(input);
    setChannels((current) => [...(current ?? []), saved]);
    setEditing(null);
    toast.success(translateNow("Saved. Send a test to check that it arrives."));
  };

  if (!channels) {
    return (
      <SettingsSection
        title={t("Alert channels")}
        description={t("Where A8S tells you about problems on your clusters.")}
      >
        {loadError ? (
          <div className="flex flex-wrap items-center justify-between gap-4" role="alert">
            <p className="m-0 text-[13px] text-(--app-text-muted)">{t(loadError)}</p>
            <button type="button" onClick={() => void load()} className="a8s-btn-glass h-9 px-4 text-[13px]">
              {t("Try again")}
            </button>
          </div>
        ) : (
          <div className="grid gap-4" role="status" aria-label={t("Loading")}>
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        )}
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title={t("Alert channels")}
      description={t("Where A8S tells you about problems on your clusters.")}
    >
      {GROUPS.map((group) => {
        const rows = channels.filter((channel) => channel.type === group.type);
        const isAdding = editing === group.type;
        return (
          <SettingsRow
            key={group.type}
            title={t(group.title)}
            description={t(rows.length > 0 || isAdding ? group.description : group.empty)}
            control={
              <button
                type="button"
                aria-label={t(group.add)}
                disabled={isAdding}
                onClick={() => setEditing(group.type)}
                className="a8s-btn-glass h-9 px-3.5 text-[13px]"
              >
                <Plus size={14} />
                {t("Add")}
              </button>
            }
          >
            {rows.length > 0 || isAdding ? (
              <ul className="m-0 list-none p-0">
                {rows.map((channel) => (
                  <li key={channel.id} className="border-t border-(--app-border) py-4 last:pb-0">
                    {editing === channel.id ? (
                      <AlertChannelForm
                        initial={channel}
                        isNew={false}
                        onCancel={() => setEditing(null)}
                        onSave={async (input) => {
                          replace(await alertChannelsClient.update(channel.id, input));
                          setEditing(null);
                          toast.success(translateNow("Settings saved successfully"));
                        }}
                        onRemove={async () => {
                          await alertChannelsClient.remove(channel.id);
                          setChannels((current) =>
                            (current ?? []).filter((item) => item.id !== channel.id),
                          );
                          setEditing(null);
                        }}
                      />
                    ) : (
                      <AlertChannelSummary
                        channel={channel}
                        onChange={replace}
                        onEdit={() => setEditing(channel.id)}
                        onTestFailed={load}
                      />
                    )}
                  </li>
                ))}
                {isAdding ? (
                  <li className="border-t border-(--app-border) pt-4">
                    <AlertChannelForm
                      isNew
                      initial={newChannel(
                        group.type,
                        group.type === "EMAIL" && rows.length === 0 ? defaultEmail : "",
                      )}
                      onSave={add}
                      onCancel={() => setEditing(null)}
                    />
                  </li>
                ) : null}
              </ul>
            ) : null}
          </SettingsRow>
        );
      })}
    </SettingsSection>
  );
}

function AlertChannelSummary({
  channel,
  onChange,
  onEdit,
  onTestFailed,
}: {
  channel: AlertChannel;
  onChange: (next: AlertChannel) => void;
  onEdit: () => void;
  /** Loads the reason that the server kept. */
  onTestFailed: () => Promise<void>;
}) {
  const { t, locale } = useDashboardI18n();
  const [isTesting, setIsTesting] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const sendTest = async () => {
    setIsTesting(true);
    try {
      onChange(await alertChannelsClient.test(channel.id));
      toast.success(translateNow("Test sent to {0}.", [channel.name]));
    } catch (error) {
      toast.error(translateNow((error as Error).message));
      await onTestFailed();
    } finally {
      setIsTesting(false);
    }
  };

  const setEnabled = async (enabled: boolean) => {
    setIsSwitching(true);
    try {
      onChange(await alertChannelsClient.update(channel.id, { ...channel, enabled }));
    } catch (error) {
      toast.error(translateNow((error as Error).message));
    } finally {
      setIsSwitching(false);
    }
  };

  const lastSent = channel.lastSentAt
    ? t("Last sent {0}", [
        new Date(channel.lastSentAt).toLocaleString(locale === "KH" ? "km-KH" : "en-GB", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      ])
    : t("Nothing sent yet");

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="grid min-w-0 grid-cols-1 gap-0.5">
        <span className="truncate text-[13.5px] font-medium text-content">{channel.name}</span>
        <span className="truncate text-[13px] text-(--app-text-muted)">
          {channel.name === channel.destination ? lastSent : `${channel.destination} · ${lastSent}`}
        </span>
        {channel.lastError ? (
          <span className="text-[13px] text-rose-700 dark:text-rose-300">{t(channel.lastError)}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isTesting}
          onClick={() => void sendTest()}
          className="a8s-btn-glass h-9 px-3.5 text-[13px]"
        >
          {isTesting ? <Loader2 size={14} className="animate-spin" /> : null}
          {t("Send test")}
        </button>
        <button type="button" onClick={onEdit} className="a8s-btn-glass h-9 px-3.5 text-[13px]">
          {t("Edit")}
        </button>
        <Switch
          className="ml-2"
          aria-label={t("Send alerts to {0}", [channel.name])}
          checked={channel.enabled}
          disabled={isSwitching}
          onCheckedChange={(checked) => void setEnabled(checked)}
        />
      </div>
    </div>
  );
}
