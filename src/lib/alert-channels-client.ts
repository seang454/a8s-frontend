export type AlertChannelType = "EMAIL" | "TELEGRAM";

export type AlertTrigger =
  | "alertOnDisconnect"
  | "alertOnNodeUnhealthy"
  | "alertOnPodCrash"
  | "alertOnMetricThreshold"
  | "alertOnLifecycle"
  | "sendResolved";

export type AlertChannelInput = {
  type: AlertChannelType;
  name: string;
  /** An email address, or a Telegram chat ID. */
  destination: string;
  enabled: boolean;
} & Record<AlertTrigger, boolean>;

export type AlertChannel = AlertChannelInput & {
  id: string;
  lastSentAt: string | null;
  lastError: string | null;
};

export type TelegramLink = {
  /** False when Telegram is switched off on the server. */
  available: boolean;
  /** False when A8S cannot read who pressed Start; the chat ID must be typed then. */
  findsChat: boolean;
  chatUrl: string | null;
  groupUrl: string | null;
};

export type TelegramChat = { id: string; title: string };

/** Fails with the reason from the server, or a general message when it gave none. */
async function call<Data>(path: string, method = "GET", body?: unknown): Promise<Data> {
  const response = await fetch(`/api/notifications/channels${path}`, {
    method,
    cache: "no-store",
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (response.status === 204) return null as Data;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.message || "Alert channels are not available right now.");
  }
  return payload as Data;
}

export const alertChannelsClient = {
  list: () => call<AlertChannel[]>(""),
  create: (input: AlertChannelInput) => call<AlertChannel>("", "POST", input),
  update: (id: string, input: AlertChannelInput) => call<AlertChannel>(`/${id}`, "PUT", input),
  remove: (id: string) => call<null>(`/${id}`, "DELETE"),
  /** Sends a real message. */
  test: (id: string) => call<AlertChannel>(`/${id}/test`, "POST"),
  createTelegramLink: () => call<TelegramLink>("/telegram-link", "POST"),
  /** Null until Start was pressed in the bot. */
  findTelegramChat: () => call<TelegramChat | null>("/telegram-chat"),
};
