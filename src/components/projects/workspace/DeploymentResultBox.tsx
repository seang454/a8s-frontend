"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CircleSlash, ExternalLink, LoaderCircle } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import type { AppCheck, AppState } from "@/lib/app-check";
import { explainAppProblem, fetchJson, type AppRuntime } from "@/lib/app-runtime";

export type DeploymentOutcome = "success" | "failed" | "canceled";

const CHECK_EVERY_MS = 5000;
// The cluster gives a slow app five minutes to start.
const MAX_CHECKS = 72;

const TONES = {
  success: { background: "var(--success-bg)", color: "var(--success-fg)" },
  warning: { background: "var(--warning-bg)", color: "var(--warning-fg)" },
  danger: { background: "var(--danger-bg)", color: "var(--danger-fg)" },
  neutral: { background: "var(--app-surface-strong)", color: "var(--app-text-muted)" },
};

/** Asks until the app answers. `null` before the first answer, "silent" or "uncertified" when that took too long. */
function useAppState(projectId: string, enabled: boolean, attempt: number) {
  const [found, setFound] = useState<{
    attempt: number;
    state: AppState | "silent" | "uncertified" | "crashing";
    status?: number;
    runtime?: AppRuntime;
  } | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    let timer: number | undefined;
    let checks = 0;

    async function check() {
      checks += 1;
      let answer: AppCheck = { state: "waiting" };
      try {
        const response = await fetch(`/api/projects/live/${encodeURIComponent(projectId)}/app-check`, { cache: "no-store" });
        if (response.ok) answer = (await response.json()) as AppCheck;
      } catch {
        // Asked again below
      }
      if (cancelled) {
        return;
      }
      // The cluster knows earlier than the address that an app cannot start
      const runtime =
        answer.state === "waiting" && checks % 3 === 0
          ? await fetchJson<AppRuntime>(`/api/projects/live/${encodeURIComponent(projectId)}/app-runtime`).catch(() => undefined)
          : undefined;
      if (cancelled) {
        return;
      }
      const done = answer.state === "online" || answer.state === "error";
      const last = !done && checks >= MAX_CHECKS;
      const gaveUp = answer.state === "certificate" ? "uncertified" : "silent";
      setFound((before) => {
        const known = runtime ?? (before?.attempt === attempt ? before.runtime : undefined);
        const crashing = answer.state === "waiting" && known?.state === "CRASHING";
        return {
          attempt,
          state: crashing ? "crashing" : last ? gaveUp : answer.state,
          status: answer.status,
          runtime: known,
        };
      });
      if (!done && !last) {
        timer = window.setTimeout(check, CHECK_EVERY_MS);
      }
    }

    void check();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [attempt, enabled, projectId]);

  return enabled && found?.attempt === attempt ? found : null;
}

/** Says how a deployment ended. A build that worked is only called online when the app really answers. */
export function DeploymentResultBox({
  projectId,
  outcome,
  buildNumber,
  deployUrl,
  reason,
  older = false,
}: {
  projectId: string;
  outcome: DeploymentOutcome;
  buildNumber?: number | null;
  deployUrl?: string | null;
  reason?: string | null;
  /** A newer build has followed, so the app that runs now says nothing about this one */
  older?: boolean;
}) {
  const { t } = useDashboardI18n();
  const [attempt, setAttempt] = useState(0);
  const app = useAppState(projectId, outcome === "success" && Boolean(deployUrl) && !older, attempt);
  const build = buildNumber ? t("Build #{0}", [buildNumber]) : t("The build");

  let tone = TONES.neutral;
  let Icon = CircleSlash;
  let title = t("Deployment canceled");
  let text = t("{0} was stopped before it was done.", [build]);

  if (outcome === "failed") {
    tone = TONES.danger;
    Icon = AlertTriangle;
    title = t("Deployment failed");
    text = reason ? t(reason) : t("The log below shows what went wrong.");
  } else if (outcome === "success" && older) {
    tone = TONES.success;
    Icon = CheckCircle2;
    title = t("This build worked");
    text = t("{0} is done. A newer build has followed it.", [build]);
  } else if (outcome === "success") {
    if (!deployUrl || app?.state === "online") {
      tone = TONES.success;
      Icon = CheckCircle2;
      title = t("Deployed successfully");
      text = deployUrl ? t("{0} is done and the app is online.", [build]) : t("{0} is done.", [build]);
    } else if (app?.state === "error") {
      tone = TONES.warning;
      Icon = AlertTriangle;
      title = t("The app shows an error");
      text = t("{0} is done, but the app answers with error {1}. Its own log shows why.", [build, app.status ?? 500]);
    } else if (app?.state === "crashing" && app.runtime) {
      tone = TONES.danger;
      Icon = AlertTriangle;
      title = t("The app keeps crashing");
      text = `${t("{0} is done, but the app cannot start.", [build])} ${explainAppProblem(app.runtime, t)}`;
    } else if (app?.state === "uncertified") {
      tone = TONES.warning;
      Icon = AlertTriangle;
      title = t("HTTPS is not ready");
      text = t("{0} is done, but the app has no valid certificate yet. Check that its domain points to your cluster.", [build]);
    } else if (app?.state === "silent") {
      tone = TONES.danger;
      Icon = AlertTriangle;
      title = t("The app does not answer");
      text = t("{0} is done, but the app did not start. Its own log shows why.", [build]);
    } else {
      tone = TONES.warning;
      Icon = LoaderCircle;
      title = app?.state === "certificate" ? t("Preparing HTTPS") : t("Starting the app");
      text =
        app?.state === "certificate"
          ? t("{0} is done. The certificate of a new app takes one or two minutes.", [build])
          : t("{0} is done. Waiting until the app answers.", [build]);
    }
  }

  return (
    <section
      role="status"
      aria-live="polite"
      className="a8s-glass-card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl p-5"
    >
      <div className="flex min-w-0 flex-[1_1_320px] items-center gap-3.5">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full" style={tone}>
          <Icon size={20} aria-hidden="true" className={Icon === LoaderCircle ? "animate-spin" : undefined} />
        </span>
        <div className="grid min-w-0 gap-0.5">
          <h3 className="m-0 text-[15px] font-semibold text-content">{title}</h3>
          <p className="m-0 text-[13px] text-muted [overflow-wrap:anywhere]">{text}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {outcome === "failed" && !older ? (
          <Link href={`/project/${projectId}/settings`} className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
            {t("Project settings")}
          </Link>
        ) : null}
        {app?.state === "crashing" || app?.state === "silent" || app?.state === "error" ? (
          <a href={`/project/${projectId}/logs?view=app`} className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
            {t("App log")}
          </a>
        ) : null}
        {app?.state === "silent" || app?.state === "uncertified" ? (
          <button type="button" onClick={() => setAttempt((current) => current + 1)} className="a8s-btn-glass h-9 px-4 text-[13px]">
            {t("Check again")}
          </button>
        ) : null}
        {deployUrl && (app?.state === "online" || app?.state === "error") ? (
          <a
            href={deployUrl}
            target="_blank"
            rel="noreferrer"
            className={`${app.state === "online" ? "a8s-btn-primary" : "a8s-btn-glass"} h-9 gap-1.5 px-4 text-[13px] no-underline`}
          >
            {t("Open app")}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </section>
  );
}
