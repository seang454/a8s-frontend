"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Loader2, Send, Trash2, Users } from "lucide-react";
import { Field } from "@/components/ui/settings-section";
import { Switch } from "@/components/ui/switch";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import {
  alertChannelsClient,
  type AlertChannelInput,
  type AlertTrigger,
  type TelegramLink,
} from "@/lib/alert-channels-client";

const TRIGGERS: { key: AlertTrigger; label: string }[] = [
  { key: "alertOnDisconnect", label: "Cluster disconnected" },
  { key: "alertOnNodeUnhealthy", label: "Server unhealthy" },
  { key: "alertOnPodCrash", label: "App crashing" },
  { key: "alertOnMetricThreshold", label: "High CPU or memory" },
  { key: "alertOnLifecycle", label: "Cluster setup failed" },
  { key: "sendResolved", label: "Problem solved" },
];

const POLL_EVERY_MS = 3000;
const POLL_FOR_MS = 5 * 60 * 1000;

/** The fields of one alert channel, new or saved. */
export function AlertChannelForm({
  initial,
  isNew,
  onSave,
  onCancel,
  onRemove,
}: {
  initial: AlertChannelInput;
  isNew: boolean;
  /** Fails with a message that is shown in the form. */
  onSave: (input: AlertChannelInput) => Promise<void>;
  onCancel: () => void;
  onRemove?: () => Promise<void>;
}) {
  const { t } = useDashboardI18n();
  const id = useId();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isTelegram = form.type === "TELEGRAM";

  const patch = (change: Partial<AlertChannelInput>) => {
    setError(null);
    setForm((current) => ({ ...current, ...change }));
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => onSave(form));
  };

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      {isTelegram && isNew ? (
        <TelegramConnect
          onFound={(chat) =>
            setForm((current) => ({
              ...current,
              destination: chat.id,
              name: current.name || chat.title,
            }))
          }
        />
      ) : null}

      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <Field
          label={t(isTelegram ? "Chat ID" : "Email address")}
          htmlFor={`${id}-destination`}
        >
          <input
            id={`${id}-destination`}
            className="a8s-form-input"
            type={isTelegram ? "text" : "email"}
            autoComplete={isTelegram ? "off" : "email"}
            value={form.destination}
            onChange={(event) => patch({ destination: event.target.value })}
          />
        </Field>
        <Field label={t("Name")} htmlFor={`${id}-name`} hint={t("Optional. Only you see it.")}>
          <input
            id={`${id}-name`}
            className="a8s-form-input"
            maxLength={80}
            value={form.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </Field>
      </div>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-3 p-0 text-[13px] font-medium text-(--app-text-soft)">
          {t("Tell me about")}
        </legend>
        <div className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
          {TRIGGERS.map((trigger) => (
            <label
              key={trigger.key}
              className="flex cursor-pointer items-center justify-between gap-4 text-[13.5px] text-content"
            >
              {t(trigger.label)}
              <Switch
                size="sm"
                checked={form[trigger.key]}
                onCheckedChange={(checked) => patch({ [trigger.key]: checked })}
              />
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="m-0 text-[13px] text-rose-700 dark:text-rose-300">
          {t(error)}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={busy || !form.destination.trim()}
          className="a8s-btn-primary h-9 px-4 text-[13px]"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : null}
          {t("Save")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="a8s-btn-glass h-9 px-4 text-[13px]"
        >
          {t("Cancel")}
        </button>
        {onRemove ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(onRemove)}
            className="a8s-btn-danger ml-auto h-9 px-3.5 text-[13px]"
          >
            <Trash2 size={14} />
            {t("Remove")}
          </button>
        ) : null}
      </div>
    </form>
  );
}

/** Opens the A8S bot with a private code and waits for the chat that answers with it. */
function TelegramConnect({ onFound }: { onFound: (chat: { id: string; title: string }) => void }) {
  const { t } = useDashboardI18n();
  const [link, setLink] = useState<TelegramLink | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    alertChannelsClient
      .createTelegramLink()
      .then((next) => {
        if (!isActive) return;
        setLink(next);
        if (!next.available) setError("Telegram alerts are switched off on this A8S server.");
      })
      .catch((cause: Error) => {
        if (isActive) setError(cause.message);
      });
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!isWaiting) return;
    let timer: ReturnType<typeof setTimeout>;
    let isActive = true;
    const stopAt = Date.now() + POLL_FOR_MS;

    const stop = (message: string | null) => {
      setIsWaiting(false);
      setError(message);
    };
    const look = async () => {
      try {
        const chat = await alertChannelsClient.findTelegramChat();
        if (!isActive) return;
        if (chat) {
          onFound(chat);
          setFound(chat.title);
          stop(null);
        } else if (Date.now() > stopAt) {
          stop("We did not hear from Telegram. Open the bot again and press Start.");
        } else {
          timer = setTimeout(look, POLL_EVERY_MS);
        }
      } catch (cause) {
        if (isActive) stop((cause as Error).message);
      }
    };
    timer = setTimeout(look, POLL_EVERY_MS);
    return () => {
      isActive = false;
      clearTimeout(timer);
    };
    // The parent passes a new function on every render; waiting must not start over for that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWaiting]);

  const startWaiting = () => {
    setError(null);
    setFound(null);
    setIsWaiting(true);
  };

  const findsChat = link?.findsChat ?? true;
  const status = error
    ? t(error)
    : found
      ? t("Connected to {0}. Now save it.", [found])
      : isWaiting
        ? t("Waiting for you to press Start in Telegram…")
        : findsChat
          ? t("Press Start in the A8S bot, or add it to your group. The chat ID is then filled in for you.")
          : t("Press Start in the bot, then enter your chat ID below.");

  return (
    <div className="grid gap-3">
      {link?.chatUrl ? (
        <div className="flex flex-wrap gap-2">
          <a
            href={link.chatUrl}
            target="_blank"
            rel="noreferrer"
            onClick={findsChat ? startWaiting : undefined}
            className="a8s-btn-glass h-9 px-3.5 text-[13px] no-underline"
          >
            <Send size={14} />
            {t("Open the bot")}
          </a>
          {link.groupUrl ? (
            <a
              href={link.groupUrl}
              target="_blank"
              rel="noreferrer"
              onClick={startWaiting}
              className="a8s-btn-glass h-9 px-3.5 text-[13px] no-underline"
            >
              <Users size={14} />
              {t("Add to a group")}
            </a>
          ) : null}
        </div>
      ) : null}
      <p
        role="status"
        className={`m-0 flex items-center gap-2 text-[13px] ${
          error ? "text-rose-700 dark:text-rose-300" : "text-(--app-text-muted)"
        }`}
      >
        {isWaiting ? <Loader2 size={14} className="shrink-0 animate-spin" /> : null}
        {status}
      </p>
    </div>
  );
}
