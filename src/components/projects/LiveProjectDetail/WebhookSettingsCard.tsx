"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Link2,
  LoaderCircle,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Webhook,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  configureLiveMicroserviceWebhook,
  configureLiveMonolithWebhook,
} from "@/lib/live-project-client";
import type {
  LiveMonolithWebhookRecord,
  MicroserviceReleaseTriggerMode,
  MonolithAutoDeployTrigger,
} from "@/types/live-project";
import { ActivePill } from "@/components/ui/active-pill";
import { formatDeploymentAge } from "@/lib/database-deployment-ui";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type WebhookSettingsCardProps = {
  kind: "monolith" | "microservices";
  projectId: string;
  projectName: string;
  webhook: LiveMonolithWebhookRecord | null;
  autoDeployEnabled: boolean;
  autoDeployBranch: string;
  onRefresh: () => void;
};

const QUICK_BRANCHES = ["main", "master", "develop"] as const;
const QUICK_TAG_PATTERNS = ["v*", "v1.*", "release-*"] as const;

function getRequiredEventChips(
  trigger: MonolithAutoDeployTrigger,
  releaseMode: MicroserviceReleaseTriggerMode,
  repoProvider?: string | null,
): string[] {
  const isGitLab = repoProvider?.trim().toUpperCase() === "GITLAB";
  if (trigger === "BRANCH") {
    return [isGitLab ? "Push events" : "push"];
  }
  if (releaseMode === "PUBLISHED_RELEASE") {
    return [isGitLab ? "Releases events" : "release"];
  }
  if (releaseMode === "TAG_PUSH") {
    return [isGitLab ? "Tag push events" : "push (tags)"];
  }
  return isGitLab
    ? ["Releases events", "Tag push events"]
    : ["release", "push (tags)"];
}

/** The last message from the repository, in words; its detail stays as the backend wrote it. */
function describeDelivery(status: string | null | undefined) {
  if (!status) {
    return null;
  }
  const detail = /\((.+)\)$/.exec(status)?.[1] ?? "";
  if (status.startsWith("triggered")) {
    return { text: "The last push started a build.", detail, failed: false };
  }
  if (status.startsWith("failed")) {
    return { text: "The last push could not start a build.", detail, failed: true };
  }
  if (status.startsWith("ignored")) {
    return { text: "The last push was ignored.", detail, failed: false };
  }
  return { text: "Your repository is connected.", detail: "", failed: false };
}

/** The webhook page of both project kinds. */
export function WebhookSettingsCard({
  kind,
  projectId,
  projectName,
  webhook,
  autoDeployEnabled,
  autoDeployBranch,
  onRefresh,
}: WebhookSettingsCardProps) {
  const { t } = useDashboardI18n();
  const [configuring, setConfiguring] = useState(false);
  const [rotatingSecret, setRotatingSecret] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [selectedTrigger, setSelectedTrigger] =
    useState<MonolithAutoDeployTrigger>(
      webhook?.autoDeployTrigger === "RELEASE" ? "RELEASE" : "BRANCH",
    );
  const [branchValue, setBranchValue] = useState(
    webhook?.branch || autoDeployBranch || "master",
  );
  const [tagPatternValue, setTagPatternValue] = useState(
    webhook?.releaseTagPattern || "",
  );
  const [autoDeployEnabledValue, setAutoDeployEnabledValue] = useState(
    // Who sets up the webhook of a monolith for the first time wants it to deploy.
    (kind === "monolith" && !webhook?.webhookConfigured) ||
      (webhook?.autoDeployEnabled ?? autoDeployEnabled),
  );
  const [releaseTriggerMode, setReleaseTriggerMode] =
    useState<MicroserviceReleaseTriggerMode>(
      webhook?.releaseTriggerMode || "BOTH",
    );

  const handleCopy = async (value: string, field: string, label: string) => {
    if (!value || value === "Not configured" || value === "Unavailable") {
      toast.info(translateNow("{0} is not available yet. Save webhook configuration first.", [label]));
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(translateNow("Copied {0}", [label]));
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      toast.error(translateNow("Failed to copy to clipboard"));
    }
  };

  const handleConfigure = async (rotateSecret = false) => {
    const cleanBranch = branchValue.trim();
    if (!cleanBranch) {
      toast.error(translateNow("Tracked branch is required."));
      return;
    }

    if (rotateSecret) {
      setRotatingSecret(true);
    } else {
      setConfiguring(true);
    }

    try {
      const configure =
        kind === "monolith" ? configureLiveMonolithWebhook : configureLiveMicroserviceWebhook;
      const result = await configure(projectId, {
        name: `${projectName}-webhook`,
        branch: cleanBranch,
        autoDeployEnabled: autoDeployEnabledValue,
        autoDeployTrigger: selectedTrigger,
        releaseTagPattern:
          selectedTrigger === "RELEASE" ? tagPatternValue.trim() : "",
        releaseTriggerMode:
          selectedTrigger === "RELEASE" ? releaseTriggerMode : undefined,
        ...(rotateSecret ? { rotateSecret: true } : {}),
      } as Parameters<typeof configureLiveMicroserviceWebhook>[1]);

      if (result.ok) {
        toast.success(
          rotateSecret
            ? translateNow("Webhook signing secret rotated")
            : selectedTrigger === "RELEASE"
              ? translateNow("Release webhook configuration saved")
              : translateNow("Branch webhook configuration saved"),
        );
        onRefresh();
        return;
      }

      toast.error(result.message || translateNow("Failed to save webhook configuration."));
    } catch {
      toast.error(translateNow("Could not reach the webhook service."));
    } finally {
      setConfiguring(false);
      setRotatingSecret(false);
    }
  };

  const webhookUrl = webhook?.webhook?.url || "";
  const webhookSecret = webhook?.webhook?.secret || "";
  const isConfigured = Boolean(webhook?.webhookConfigured);
  const isActive = isConfigured && autoDeployEnabledValue;
  const providerName =
    webhook?.repoProvider?.trim().toUpperCase() === "GITLAB"
      ? "GitLab"
      : "GitHub";
  const delivery = describeDelivery(webhook?.lastDeliveryStatus);
  const eventChips = getRequiredEventChips(
    selectedTrigger,
    releaseTriggerMode,
    webhook?.repoProvider,
  );

  const actionLabel =
    selectedTrigger === "RELEASE"
      ? isConfigured
        ? "Save Release Webhook"
        : "Enable Release Webhook"
      : isConfigured
        ? "Save Branch Webhook"
        : "Enable Branch Webhook";

  return (
    <div className="space-y-5">
      {/* Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {t("Webhook Status")}
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                isActive
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : isConfigured
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    : "a8s-glass-subcard text-muted"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isActive
                  ? "animate-pulse bg-emerald-500"
                  : isConfigured
                    ? "bg-amber-400"
                    : "bg-content-muted/40"
              }`}
            />
            <p className="text-sm font-semibold tracking-tight text-content">
              {isActive
                ? t("Active & Listening")
                : isConfigured
                  ? t("Configured (Paused)")
                  : t("Ready to Configure")}
            </p>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {isActive
              ? t("Auto-deploys on matching repository events")
              : t("Save settings below to activate webhook delivery")}
          </p>
          {delivery ? (
            <p
              role="status"
              className="mt-2 text-xs [overflow-wrap:anywhere]"
              style={{ color: delivery.failed ? "var(--danger-fg)" : "var(--app-text)" }}
            >
              {t(delivery.text)}
              {delivery.detail ? ` ${t(delivery.detail)}` : ""}
              {webhook?.lastDeliveryAt ? ` · ${t(formatDeploymentAge(webhook.lastDeliveryAt))}` : ""}
            </p>
          ) : null}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.04 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {t("Trigger Strategy")}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
              {selectedTrigger === "RELEASE" ? (
                <Tag className="h-3.5 w-3.5" />
              ) : (
                <GitBranch className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold tracking-tight text-content">
            {selectedTrigger === "RELEASE" ? "Release / Tag" : "Branch Push"}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            Branch:{" "}
            <code className="a8s-glass-subcard rounded px-1.5 py-0.5 font-mono text-[11px] text-content">
              {branchValue || "master"}
            </code>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08 }}
          className="a8s-glass-card rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted">
              {t("Required Events")}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-500/12 text-slate-600 dark:text-slate-300">
              <Zap className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {eventChips.map((ev) => (
              <code
                key={ev}
                className="rounded-md border border-slate-500/25 bg-slate-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {ev}
              </code>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">
            {t("Provider:")}{" "}{providerName} · HMAC-SHA256
          </p>
        </motion.div>
      </div>

      {/* Main 2-Column Webhook Studio */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Left Column: Trigger Configuration */}
        <div className="a8s-glass-card flex flex-col justify-between rounded-2xl">
          <div className="space-y-5 p-6">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--dashboard-border-soft)] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Webhook className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-tight text-content">
                    {t("Trigger Configuration")}
                  </h3>
                  <p className="text-xs text-muted">
                    {t(
                      kind === "monolith"
                        ? "Choose which repository pushes or releases redeploy this app."
                        : "Choose how repository pushes or releases trigger workspace redeploys.",
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Segmented Mode Switcher */}
            <div className="a8s-glass-tray grid grid-cols-2 gap-1.5 rounded-full p-1">
              <button
                type="button"
                onClick={() => setSelectedTrigger("BRANCH")}
                className={`relative isolate flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                  selectedTrigger === "BRANCH" ? "text-white" : "text-muted hover:text-content"
                }`}
              >
                {selectedTrigger === "BRANCH" ? <ActivePill layoutId="webhook-settings-card-1" /> : null}
                <GitBranch className="h-3.5 w-3.5" />
                Branch Push
              </button>
              <button
                type="button"
                onClick={() => setSelectedTrigger("RELEASE")}
                className={`flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  selectedTrigger === "RELEASE"
                    ? "bg-primary text-primary-foreground "
                    : "text-muted hover:text-content"
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                Release / Tag
              </button>
            </div>

            {/* Branch Input + Quick Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted">
                  {selectedTrigger === "RELEASE" ? t("Default Branch") : t("Tracked Branch")}
                </label>
                <div className="flex items-center gap-1">
                  {QUICK_BRANCHES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBranchValue(b)}
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium transition cursor-pointer ${
                        branchValue === b
                          ? "bg-primary text-primary-foreground"
                          : "a8s-glass-subcard text-muted hover:text-content"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={branchValue}
                onChange={(e) => setBranchValue(e.target.value)}
                placeholder="master"
                className="h-10 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] px-3.5 font-mono text-sm text-content outline-none transition focus:border-[var(--form-input-focus-border)] focus:ring-2 focus:ring-primary/15"
              />
            </div>

            {/* Release Mode Options */}
            {selectedTrigger === "RELEASE" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-muted">
                    {t("Release Signal Source")}
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: "PUBLISHED_RELEASE" as const,
                          title: "Published Release",
                          desc: "Deploy only when a formal release is published.",
                          events: ["release"],
                          icon: Sparkles,
                        },
                        {
                          id: "TAG_PUSH" as const,
                          title: "Version Tag Push",
                          desc: "Deploy when a git tag like v1.0.0 is pushed.",
                          events: ["push"],
                          icon: Tag,
                        },
                        {
                          id: "BOTH" as const,
                          title: "Release or Tag",
                          desc: "Accept either a published release or a tag push.",
                          events: ["release", "push"],
                          icon: Zap,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = releaseTriggerMode === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setReleaseTriggerMode(opt.id)}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition cursor-pointer ${
                            active
                              ? "border-primary bg-primary text-primary-foreground "
                              : "a8s-glass-subcard text-content hover:opacity-95"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                                  active
                                    ? "bg-white/15 text-white"
                                    : "a8s-glass-elevated text-muted"
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              {active && (
                                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                              )}
                            </div>
                            <p className="mt-2.5 text-xs font-semibold">
                              {t(opt.title)}
                            </p>
                            <p
                              className={`mt-1 text-[11px] leading-relaxed ${
                                active ? "text-primary-foreground/80" : "text-muted"
                              }`}
                            >
                              {t(opt.desc)}
                            </p>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1">
                            {opt.events.map((ev) => (
                              <code
                                key={ev}
                                className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                                  active
                                    ? "bg-white/15 text-emerald-300"
                                    : "a8s-glass-tray text-muted"
                                }`}
                              >
                                {ev}
                              </code>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Version Pattern Input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-muted">
                      {t("Version Pattern (Optional)")}
                    </label>
                    <div className="flex items-center gap-1">
                      {QUICK_TAG_PATTERNS.map((pat) => (
                        <button
                          key={pat}
                          type="button"
                          onClick={() => setTagPatternValue(pat)}
                          className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium transition cursor-pointer ${
                            tagPatternValue === pat
                              ? "bg-primary text-primary-foreground"
                              : "a8s-glass-subcard text-muted hover:text-content"
                          }`}
                        >
                          {pat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={tagPatternValue}
                    onChange={(e) => setTagPatternValue(e.target.value)}
                    placeholder={t("Leave blank to accept any version, or e.g. v*")}
                    className="h-10 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] px-3.5 font-mono text-sm text-content outline-none transition focus:border-[var(--form-input-focus-border)] focus:ring-2 focus:ring-primary/15"
                  />
                </div>
              </div>
            )}

            {/* Auto-Deploy Toggle Card */}
            <div className="a8s-glass-subcard flex items-center justify-between gap-4 rounded-xl p-4">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-content">
                  {t("Enable Automatic Redeploy")}
                </p>
                <p className="text-xs leading-relaxed text-muted">
                  {selectedTrigger === "BRANCH" ? (
                    <>
                      {t("Automatically rebuild and redeploy whenever")}{" "}
                      <code className="a8s-glass-tray rounded px-1 py-0.5 font-mono text-[11px] text-content">
                        {branchValue || "master"}
                      </code>{" "}
                      {t("receives a")}{" "}
                      <code className="a8s-glass-tray rounded px-1 py-0.5 font-mono text-[11px] text-content">
                        push
                      </code>{" "}
                      {t("event. Tag pushes are ignored in branch mode.")}
                    </>
                  ) : (
                    <>
                      {t("Automatically deploy when a matching release or version tag is received from")}{" "}{providerName}.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoDeployEnabledValue}
                onClick={() => setAutoDeployEnabledValue((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  autoDeployEnabledValue ? "bg-emerald-500" : "bg-content-muted/30"
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                    autoDeployEnabledValue ? "translate-x-5.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Clean Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--dashboard-border-soft)] px-6 py-4 rounded-b-xl">
            <span className="text-xs text-muted">
              {isConfigured
                ? t("Changes take effect immediately on the next delivery.")
                : t("Generates your live endpoint URL and HMAC signing secret.")}
            </span>
            <button
              type="button"
              disabled={configuring}
              onClick={() => void handleConfigure(false)}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {configuring ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Webhook className="h-4 w-4" />
              )}
              {configuring ? t("Saving…") : t(actionLabel)}
            </button>
          </div>
        </div>

        {/* Right Column: Live Endpoint Credentials + Provider Setup Guide */}
        <div className="flex flex-col gap-5">
          {/* Credentials Card */}
          <div className="a8s-glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--dashboard-border-soft)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-content">
                    {t("Endpoint Credentials")}
                  </h4>
                  <p className="text-[11px] text-muted">
                    {t("Paste these values into your")}{" "}{providerName}{" "}{t("webhook settings.")}
                  </p>
                </div>
              </div>
            </div>

            {/* Payload URL */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                  <Link2 className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" />
                  Payload URL
                </span>
                <span className="a8s-glass-subcard rounded-full px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted">
                  application/json
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="a8s-glass-subcard min-w-0 flex-1 truncate rounded-xl px-3 py-2.5 font-mono text-xs text-content">
                  {webhookUrl || t("Loading endpoint URL…")}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(webhookUrl, "url", "Payload URL")}
                  className="a8s-btn-glass inline-flex h-9 w-9 shrink-0 items-center justify-center cursor-pointer"
                  title={t("Copy Payload URL")}
                >
                  {copiedField === "url" ? (
                    <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Signing Secret */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                  <KeyRound className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                  Signing Secret
                </span>
                <button
                  type="button"
                  disabled={rotatingSecret}
                  onClick={() => void handleConfigure(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 transition hover:opacity-80 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${rotatingSecret ? "animate-spin" : ""}`}
                  />
                  {t("Rotate secret")}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="a8s-glass-subcard min-w-0 flex-1 truncate rounded-xl px-3 py-2.5 font-mono text-xs text-content">
                  {webhookSecret
                    ? secretRevealed
                      ? webhookSecret
                      : "•".repeat(28)
                    : t("Loading secret…")}
                </div>
                <button
                  type="button"
                  onClick={() => setSecretRevealed((v) => !v)}
                  className="a8s-btn-glass inline-flex h-9 w-9 shrink-0 items-center justify-center cursor-pointer"
                  title={secretRevealed ? t("Hide secret") : t("Reveal secret")}
                >
                  {secretRevealed ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(webhookSecret, "secret", "Signing Secret")
                  }
                  className="a8s-btn-glass inline-flex h-9 w-9 shrink-0 items-center justify-center cursor-pointer"
                  title={t("Copy Signing Secret")}
                >
                  {copiedField === "secret" ? (
                    <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3-Step Quick Setup Guide */}
          <div className="a8s-glass-card rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-semibold text-muted">
              {providerName}{" "}{t("Quick Setup")}
            </h4>
            <ol className="space-y-2.5 text-xs text-muted">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  1
                </span>
                <span>
                  {t("Open your repository")}{" "}
                  <strong className="text-content">
                    Settings → Webhooks → Add webhook
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  2
                </span>
                <span>
                  {t("Paste the")}{" "}<strong className="text-content">Payload URL</strong>{t(", set Content type to")}{" "}
                  <code className="a8s-glass-subcard rounded px-1.5 py-0.5 font-mono text-[11px] text-content">
                    application/json
                  </code>
                  {t(", and paste the")}{" "}
                  <strong className="text-content">Signing Secret</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  3
                </span>
                <span>
                  {t("Select")}{" "}
                  {eventChips.map((ev, i) => (
                    <span key={ev}>
                      {i > 0 ? " and " : ""}
                      <code className="a8s-glass-subcard rounded px-1.5 py-0.5 font-mono text-[11px] text-content">
                        {ev}
                      </code>
                    </span>
                  ))}{" "}
                  {t("events, then click")}{" "}
                  <strong className="text-content">Add webhook</strong>.
                </span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
