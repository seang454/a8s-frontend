/**
 * What the address of a deployed app says:
 * - online: the app answers
 * - error: the app answers, but its home page is broken
 * - certificate: the app's HTTPS certificate is still being made
 * - waiting: nothing answers yet
 */
export type AppState = "online" | "error" | "certificate" | "waiting";
export type AppCheck = { state: AppState; status?: number };

/** Only a public web address: the server opens it, and must not be sent into its own network. */
export function isCheckableAppUrl(value: string | null | undefined): value is string {
  try {
    const url = new URL(value ?? "");
    return (
      url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(url.hostname) &&
      !/\.(?:local|localhost|internal|lan|home|svc)$/i.test(url.hostname)
    );
  } catch {
    return false;
  }
}

/** `body` is only needed for a 404, which Traefik also sends while no app is ready. */
export function readAppAnswer(status: number, body: string): AppCheck {
  if ((status >= 502 && status <= 504) || status >= 520) return { state: "waiting", status };
  if (status === 404 && body.trim() === "404 page not found") return { state: "waiting", status };
  return { state: status >= 500 ? "error" : "online", status };
}

/** A new app is first served with a certificate of Traefik itself, which nobody trusts. */
export function readAppFailure(error: unknown): AppCheck {
  const code = String((error as { cause?: { code?: unknown } } | null)?.cause?.code ?? "");
  return { state: /CERT|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code) ? "certificate" : "waiting" };
}
