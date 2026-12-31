"use client";

import { useState } from "react";
import { Check, CircleCheck, Copy, Eye, EyeOff, Globe, KeyRound, LoaderCircle, Lock } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PublicPortHint } from "@/components/projects/PublicPortHint";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import {
  clusterConnection,
  fillPassword,
  hidePassword,
  internetConnection,
  needsPassword,
  type ConnectionText,
} from "@/lib/database-connect";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

function CopyButton({ value, name, prominent = false }: { value: string; name: string; prominent?: boolean }) {
  const { t } = useDashboardI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // the text can still be selected by hand
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? t("Copied") : t("Copy {0}", [name])}
      className={`${prominent ? "a8s-btn-primary" : "a8s-btn-glass"} min-h-9 shrink-0 px-3.5 text-[13px]`}
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {t(copied ? "Copied" : "Copy")}
    </button>
  );
}

/** The password is shown once, and hidden at first: this page is often shared as a picture. */
export function OneTimePassword({ password }: { password: string }) {
  const { t } = useDashboardI18n();
  const [shown, setShown] = useState(false);

  return (
    <section
      aria-label={t("Password")}
      className="grid gap-3 rounded-xl border px-4 py-3.5"
      style={{
        borderColor: "color-mix(in srgb, var(--warning-fg) 40%, var(--dashboard-border) 60%)",
        background: "var(--warning-bg)",
      }}
    >
      <p className="m-0 flex items-start gap-2 text-sm font-semibold leading-relaxed text-(--dashboard-text)">
        <KeyRound size={16} className="mt-1 shrink-0 text-(--warning-fg)" aria-hidden="true" />
        {t("Save your password now. A8S shows it only this one time.")}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 basis-52 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-2 font-mono text-sm text-(--dashboard-text) [overflow-wrap:anywhere]">
          {shown ? password : "••••••••••••"}
        </code>
        <button
          type="button"
          onClick={() => setShown((current) => !current)}
          aria-pressed={shown}
          aria-label={t(shown ? "Hide password" : "Show password")}
          className="a8s-btn-glass min-h-9 px-3.5 text-[13px]"
        >
          {shown ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
          {t(shown ? "Hide" : "Show")}
        </button>
        <CopyButton value={password} name={t("Password")} prominent />
      </div>
    </section>
  );
}

function howToUse(text: ConnectionText, passwordKnown: boolean) {
  if (text.label === "cqlsh command") return "Run it in a terminal. It asks for the password.";
  if (!needsPassword(text.value)) return "Use it in your app together with your username and password.";
  return passwordKnown
    ? "Paste it into your app. The copied text already contains your password."
    : "Paste it into your app, and write your password in place of <password>.";
}

/** One text to copy, first for the internet and, if asked for, for apps in the cluster. */
export function DatabaseConnectPanel({
  deployment,
  password,
}: {
  deployment: DatabaseDeploymentRecord;
  /** Only right after creation; later the texts have a gap for it. */
  password: string | null;
}) {
  const { t } = useDashboardI18n();
  const internet = internetConnection(deployment);
  const [wanted, setWanted] = useState<"internet" | "cluster">("internet");
  const fromInternet = Boolean(internet) && wanted === "internet";
  const connection = fromInternet ? internet : clusterConnection(deployment);
  const [main, ...others] = connection?.texts ?? [];
  const reachable = deployment.publicReady === true;

  const toCopy = (value: string) => (password ? fillPassword(value, password) : value);
  const toShow = (value: string) => (password ? hidePassword(value) : value);

  return (
    <section className="grid gap-4" aria-labelledby="connect-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="connect-title" className="m-0 text-lg font-semibold text-(--dashboard-text)">
          {t("Connect")}
        </h2>
        {internet ? (
          <SegmentedControl
            label={t("Where do you connect from?")}
            value={wanted}
            onChange={setWanted}
            options={[
              { value: "internet", label: t("From the internet") },
              { value: "cluster", label: t("Inside the cluster") },
            ]}
          />
        ) : null}
      </div>

      <p role="status" className="m-0 flex items-start gap-2 text-sm leading-relaxed text-(--dashboard-muted)">
        {!fromInternet ? (
          <Lock size={15} className="mt-1 shrink-0" aria-hidden="true" />
        ) : reachable ? (
          <CircleCheck size={15} className="mt-1 shrink-0 text-(--success-fg)" aria-hidden="true" />
        ) : (
          <LoaderCircle size={15} className="mt-1 shrink-0 animate-spin text-(--warning-fg) motion-reduce:animate-none" aria-hidden="true" />
        )}
        {t(
          !fromInternet
            ? internet
              ? "For apps that run in the same cluster. This is faster, and it works without the internet."
              : "Only apps in the same cluster can connect. Internet access can be switched on when a database is created."
            : reachable
              ? "The address works. Connections are encrypted, and no certificate file is needed."
              : "The address and its certificate are being prepared. This usually takes a few minutes after the database starts.",
        )}
      </p>
      {fromInternet ? <PublicPortHint deployment={deployment} /> : null}

      {connection && main ? (
        <>
          <div className="grid gap-3 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft) p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 text-sm font-semibold text-(--dashboard-text)">{t(main.label)}</h3>
              <CopyButton value={toCopy(main.value)} name={t(main.label)} prominent />
            </div>
            <code className="font-mono text-[13px] leading-relaxed text-(--dashboard-text) [overflow-wrap:anywhere]">{toShow(main.value)}</code>
            <p className="m-0 text-[13px] leading-relaxed text-(--dashboard-muted)">
              {t(howToUse(main, Boolean(password)))}
              {others.some((text) => text.label === "JDBC URL") ? ` ${t("For DataGrip or DBeaver, copy the JDBC URL below, and type the username and password there.")}` : null}
            </p>
          </div>

          <dl className="m-0 grid divide-y divide-(--dashboard-border-soft) border-y border-(--dashboard-border-soft)">
            <Row label={t("Address")} value={connection.host} />
            <Row label={t("Port")} value={String(connection.port)} />
            <Row label={t("Database")} value={deployment.databaseName} />
            <Row label={t("Username")} value={deployment.username} />
            {others.map((text) => (
              <Row key={text.id} label={t(text.label)} value={toShow(text.value)} copy={toCopy(text.value)} />
            ))}
          </dl>
        </>
      ) : (
        <p className="m-0 text-sm text-(--dashboard-muted)">{t("The address is not known yet.")}</p>
      )}
    </section>
  );
}

function Row({ label, value, copy }: { label: string; value: string; copy?: string }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
      <dt className="text-[13px] text-(--dashboard-muted) max-sm:col-span-2">{label}</dt>
      <dd className="m-0 min-w-0 font-mono text-[13px] leading-relaxed text-(--dashboard-text) [overflow-wrap:anywhere]">{value}</dd>
      <CopyButton value={copy ?? value} name={label} />
    </div>
  );
}

export function PublicBadge({ isPublic }: { isPublic: boolean }) {
  const { t } = useDashboardI18n();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-xs text-(--dashboard-muted)">
      {isPublic ? <Globe size={12} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}
      {t(isPublic ? "Internet, encrypted" : "Only inside the cluster")}
    </span>
  );
}
