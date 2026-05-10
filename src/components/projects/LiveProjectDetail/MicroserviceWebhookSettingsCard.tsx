"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  Link2,
  LoaderCircle,
  Radio,
  Settings2,
  ShieldCheck,
  Tag,
  Webhook,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { configureLiveMicroserviceWebhook } from "@/lib/live-project-client";
import { borderRadius } from "@/styles/border";
import type {
  LiveMonolithWebhookRecord,
  MicroserviceReleaseTriggerMode,
  MonolithAutoDeployTrigger,
} from "@/types/live-project";

type MicroserviceWebhookSettingsCardProps = {
  projectId: string;
  projectName: string;
  webhook: LiveMonolithWebhookRecord | null;
  autoDeployEnabled: boolean;
  autoDeployBranch: string;
  onRefresh: () => void;
};

export function MicroserviceWebhookSettingsCard({
  projectId,
  projectName,
  webhook,
  autoDeployEnabled,
  autoDeployBranch,
  onRefresh,
}: MicroserviceWebhookSettingsCardProps) {
  const [configuring, setConfiguring] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [selectedTrigger, setSelectedTrigger] =
    useState<MonolithAutoDeployTrigger>("BRANCH");
  const [branchValue, setBranchValue] = useState(autoDeployBranch || "main");
  const [tagPatternValue, setTagPatternValue] = useState("");
  const [autoDeployEnabledValue, setAutoDeployEnabledValue] =
    useState(autoDeployEnabled);
  const [releaseTriggerMode, setReleaseTriggerMode] =
    useState<MicroserviceReleaseTriggerMode>("BOTH");

  useEffect(() => {
    const nextTrigger =
      webhook?.autoDeployTrigger === "RELEASE" ? "RELEASE" : "BRANCH";
    setSelectedTrigger(nextTrigger);
    setBranchValue(webhook?.branch || autoDeployBranch || "main");
    setTagPatternValue(webhook?.releaseTagPattern || "");
    setAutoDeployEnabledValue(webhook?.autoDeployEnabled ?? autoDeployEnabled);
    setReleaseTriggerMode(webhook?.releaseTriggerMode || "BOTH");
  }, [autoDeployBranch, autoDeployEnabled, webhook]);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleConfigure = async () => {
    const cleanBranch = branchValue.trim();
    if (!cleanBranch) {
      toast.error("Branch is required");
      return;
    }

    setConfiguring(true);
    try {
      const result = await configureLiveMicroserviceWebhook(projectId, {
        name: `${projectName}-webhook`,
        branch: cleanBranch,
        autoDeployEnabled: autoDeployEnabledValue,
        autoDeployTrigger: selectedTrigger,
        releaseTagPattern:
          selectedTrigger === "RELEASE" ? tagPatternValue.trim() : "",
        releaseTriggerMode:
          selectedTrigger === "RELEASE" ? releaseTriggerMode : undefined,
      });

      if (result.ok) {
        toast.success(
          selectedTrigger === "RELEASE"
            ? "Release webhook configured successfully"
            : "Branch webhook configured successfully",
        );
        onRefresh();
        return;
      }

      toast.error(result.message || "Failed to configure webhook");
    } catch {
      toast.error("An error occurred");
    } finally {
      setConfiguring(false);
    }
  };

  const webhookUrl = webhook?.webhook?.url || "Not configured";
  const webhookSecret = webhook?.webhook?.secret || "Unavailable";
  const webhookEvents =
    selectedTrigger === "RELEASE"
      ? releaseEventLabel(webhook?.repoProvider, releaseTriggerMode)
      : "push";
  const isConfigured = Boolean(webhook?.webhookConfigured);
  const isActive = autoDeployEnabledValue && isConfigured;
  const actionLabel =
    selectedTrigger === "RELEASE"
      ? isConfigured
        ? "Update Release Webhook"
        : "Create Release Webhook"
      : isConfigured
        ? "Update Branch Webhook"
        : "Create Branch Webhook";

  return (
    <div className="grid gap-6" style={{ minWidth: 0 }}>
      <div
        className="grid gap-0 overflow-hidden rounded-2xl border"
        style={{
          borderColor: "var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow:
            "0 1px 3px var(--dashboard-shadow), 0 8px 24px color-mix(in srgb, var(--dashboard-shadow) 60%, transparent)",
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-4"
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="grid rounded-xl"
              style={{
                width: 40,
                height: 40,
                placeItems: "center",
                background:
                  "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent) 14%, transparent) 0%, color-mix(in srgb, var(--dashboard-accent) 6%, transparent) 100%)",
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, transparent)",
                color: "var(--dashboard-accent)",
                flexShrink: 0,
              }}
            >
              <Webhook size={20} strokeWidth={1.8} />
            </div>

            <div className="grid gap-0.5">
              <h3
                className="m-0 type-body-strong"
                style={{
                  fontSize: 17,
                  color: "var(--dashboard-text)",
                  letterSpacing: 0,
                }}
              >
                Microservice Webhook
              </h3>
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted)", fontSize: 13 }}
              >
                Trigger workspace redeploys from branch pushes or release versions.
              </span>
            </div>
          </div>

          {isActive ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{
                background:
                  "linear-gradient(135deg, color-mix(in srgb, #34d399 12%, transparent) 0%, color-mix(in srgb, #10b981 8%, transparent) 100%)",
                color: "#34d399",
                border:
                  "1px solid color-mix(in srgb, #34d399 22%, transparent)",
                boxShadow:
                  "0 0 12px color-mix(in srgb, #34d399 10%, transparent)",
              }}
            >
              <Radio size={10} strokeWidth={3} />
              Active
            </span>
          ) : null}
        </div>

        <div
          className="grid gap-4"
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
          >
            <WebhookModeButton
              active={selectedTrigger === "BRANCH"}
              icon={<GitBranch size={15} />}
              label="Branch"
              onClick={() => setSelectedTrigger("BRANCH")}
            />
            <WebhookModeButton
              active={selectedTrigger === "RELEASE"}
              icon={<Tag size={15} />}
              label="Release"
              onClick={() => setSelectedTrigger("RELEASE")}
            />
          </div>

          <label className="grid gap-1.5">
            <span
              className="text-[11px] font-bold uppercase"
              style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
            >
              {selectedTrigger === "RELEASE" ? "Default Branch" : "Branch"}
            </span>
            <input
              value={branchValue}
              onChange={(event) => setBranchValue(event.target.value)}
              className="w-full rounded-lg border px-3 text-sm outline-none"
              style={{
                height: 40,
                borderColor: "var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
              }}
            />
          </label>

          {selectedTrigger === "RELEASE" ? (
            <>
              <div className="grid gap-1.5">
                <span
                  className="text-[11px] font-bold uppercase"
                  style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
                >
                  Release Source
                </span>
                <div
                  className="grid gap-3 rounded-2xl border p-3"
                  style={{
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    borderColor: "var(--dashboard-border-soft)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
                  }}
                >
                  <ReleaseSourceOptionCard
                    active={releaseTriggerMode === "PUBLISHED_RELEASE"}
                    icon={<Webhook size={15} />}
                    label="Published Release"
                    description="Only deploy when a release is published from the repository provider."
                    helper={releaseSourceEventRequirement(
                      webhook?.repoProvider,
                      "PUBLISHED_RELEASE",
                    )}
                    onClick={() => setReleaseTriggerMode("PUBLISHED_RELEASE")}
                  />
                  <ReleaseSourceOptionCard
                    active={releaseTriggerMode === "TAG_PUSH"}
                    icon={<Tag size={15} />}
                    label="Version Tag Push"
                    description="Deploy from pushed tags like `v1.0.0` without needing a formal release."
                    helper={releaseSourceEventRequirement(
                      webhook?.repoProvider,
                      "TAG_PUSH",
                    )}
                    onClick={() => setReleaseTriggerMode("TAG_PUSH")}
                  />
                  <ReleaseSourceOptionCard
                    active={releaseTriggerMode === "BOTH"}
                    icon={<Zap size={15} />}
                    label="Release Or Tag"
                    description="Accept either a published release or a pushed version tag."
                    helper={releaseSourceEventRequirement(
                      webhook?.repoProvider,
                      "BOTH",
                    )}
                    onClick={() => setReleaseTriggerMode("BOTH")}
                  />
                </div>
                <span
                  className="text-xs"
                  style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
                >
                  Choose which signal should count as a release deployment trigger.
                </span>
              </div>

              <label className="grid gap-1.5">
                <span
                  className="text-[11px] font-bold uppercase"
                  style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
                >
                  Version Pattern
                </span>
                <input
                  value={tagPatternValue}
                  onChange={(event) => setTagPatternValue(event.target.value)}
                  placeholder="v* or v1.*"
                  className="w-full rounded-lg border px-3 text-sm outline-none"
                  style={{
                    height: 40,
                    borderColor: "var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                    color: "var(--dashboard-text)",
                  }}
                />
                <span
                  className="text-xs"
                  style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
                >
                  {releasePatternHelp(releaseTriggerMode)}
                </span>
              </label>
            </>
          ) : null}

          <label
            className="flex items-start justify-between gap-3 rounded-xl border px-4 py-3"
            style={{
              borderColor: "var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <div className="grid gap-1">
              <span
                className="text-sm font-semibold"
                style={{ color: "var(--dashboard-text)" }}
              >
                Enable auto deploy
              </span>
              <span
                className="text-xs"
                style={{ color: "var(--dashboard-muted)" }}
              >
                {selectedTrigger === "RELEASE"
                  ? releaseAutoDeployHelp(releaseTriggerMode)
                  : "Deploy this workspace when the tracked branch receives a push."}
              </span>
              {selectedTrigger === "BRANCH" ? (
                <span
                  className="text-xs"
                  style={{ color: "var(--dashboard-muted)" }}
                >
                  Requires the repository webhook to send the `push` event. Tag pushes are ignored in branch mode.
                </span>
              ) : null}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={autoDeployEnabledValue}
              onClick={() => setAutoDeployEnabledValue((current) => !current)}
              className="inline-flex h-7 w-12 items-center rounded-full border transition-all"
              style={{
                borderColor: autoDeployEnabledValue
                  ? "color-mix(in srgb, var(--dashboard-accent) 52%, var(--dashboard-border) 48%)"
                  : "var(--dashboard-border)",
                background: autoDeployEnabledValue
                  ? "color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-panel) 82%)"
                  : "var(--dashboard-panel-soft)",
                justifyContent: autoDeployEnabledValue ? "flex-end" : "flex-start",
                padding: "2px",
              }}
            >
              <span
                className="block h-5 w-5 rounded-full"
                style={{
                  background: autoDeployEnabledValue
                    ? "var(--dashboard-accent)"
                    : "color-mix(in srgb, var(--dashboard-text) 28%, white 72%)",
                }}
              />
            </button>
          </label>
        </div>

        <div
          className="grid gap-px"
          style={{
            gridTemplateColumns: "1fr",
            background: "var(--dashboard-border-soft)",
          }}
        >
          <WebhookMetricRow
            label="Payload URL"
            value={webhookUrl}
            icon={<Link2 size={15} strokeWidth={2} />}
            iconColor="var(--dashboard-accent)"
            onCopy={() => handleCopy(webhookUrl, "url")}
            copied={copiedField === "url"}
          />
          <WebhookMetricRow
            label="Events"
            value={webhookEvents}
            icon={<Zap size={15} strokeWidth={2} />}
            iconColor="#a78bfa"
          />
          <WebhookMetricRow
            label="Secret"
            value={webhookSecret}
            icon={<ShieldCheck size={15} strokeWidth={2} />}
            iconColor="#34d399"
            secret
            revealed={secretRevealed}
            onToggleSecret={() => setSecretRevealed((current) => !current)}
            onCopy={() => handleCopy(webhookSecret, "secret")}
            copied={copiedField === "secret"}
          />
        </div>

        <div className="grid gap-2" style={{ padding: "16px 24px 20px" }}>
          <button
            onClick={handleConfigure}
            disabled={configuring}
            className="flex w-full items-center justify-center gap-2.5 font-semibold disabled:opacity-50"
            style={{
              height: 48,
              borderRadius: borderRadius.lg,
              border: "none",
              background:
                "linear-gradient(135deg, var(--dashboard-accent) 0%, color-mix(in srgb, var(--dashboard-accent) 85%, #000 15%) 100%)",
              color: "#ffffff",
              fontSize: 14,
              letterSpacing: "0.01em",
              cursor: configuring ? "wait" : "pointer",
              boxShadow:
                "0 2px 8px color-mix(in srgb, var(--dashboard-accent) 20%, transparent), 0 1px 2px color-mix(in srgb, var(--dashboard-accent) 10%, transparent)",
            }}
          >
            {configuring ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Settings2 size={17} strokeWidth={2} />
            )}
            {configuring ? "Saving..." : actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function releaseEventLabel(
  repoProvider: string | null | undefined,
  mode: MicroserviceReleaseTriggerMode,
) {
  const normalizedProvider = (repoProvider || "").trim().toLowerCase();
  if (normalizedProvider === "gitlab") {
    if (mode === "PUBLISHED_RELEASE") return "release";
    if (mode === "TAG_PUSH") return "tag_push";
    return "release, tag_push";
  }

  if (mode === "PUBLISHED_RELEASE") return "release";
  if (mode === "TAG_PUSH") return "push(tags)";
  return "release, push(tags)";
}

function releasePatternHelp(mode: MicroserviceReleaseTriggerMode) {
  if (mode === "PUBLISHED_RELEASE") {
    return "Leave it blank to accept any published release version.";
  }
  if (mode === "TAG_PUSH") {
    return "Leave it blank to accept any pushed version tag.";
  }
  return "Leave it blank to accept any matching published release or pushed tag.";
}

function releaseAutoDeployHelp(mode: MicroserviceReleaseTriggerMode) {
  if (mode === "PUBLISHED_RELEASE") {
    return "Deploy this workspace when a matching published release is created.";
  }
  if (mode === "TAG_PUSH") {
    return "Deploy this workspace when a matching version tag is pushed.";
  }
  return "Deploy this workspace when a matching published release or version tag is received.";
}

function releaseSourceEventRequirement(
  repoProvider: string | null | undefined,
  mode: MicroserviceReleaseTriggerMode,
) {
  const normalizedProvider = (repoProvider || "").trim().toLowerCase();
  const releaseEventName =
    normalizedProvider === "gitlab" ? "`Release Hook`" : "`Release`";
  const pushEventName =
    normalizedProvider === "gitlab" ? "`Tag Push Hook`" : "`Push`";

  if (mode === "PUBLISHED_RELEASE") {
    return `Needs ${releaseEventName}.`;
  }
  if (mode === "TAG_PUSH") {
    return `Needs ${pushEventName}.`;
  }
  return `Needs ${releaseEventName} and ${pushEventName}.`;
}

function WebhookModeButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold"
      style={{
        height: 40,
        borderColor: active
          ? "color-mix(in srgb, var(--dashboard-accent) 52%, var(--dashboard-border) 48%)"
          : "var(--dashboard-border)",
        background: active
          ? "color-mix(in srgb, var(--dashboard-accent) 14%, var(--dashboard-panel) 86%)"
          : "var(--dashboard-panel-soft)",
        color: active ? "var(--dashboard-accent)" : "var(--dashboard-text)",
        cursor: "pointer",
        transition:
          "background 180ms ease, border-color 180ms ease, color 180ms ease",
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function ReleaseSourceOptionCard({
  active,
  icon,
  label,
  description,
  helper,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  description: string;
  helper: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid gap-2 rounded-xl border p-4 text-left"
      style={{
        minHeight: 124,
        borderColor: active
          ? "color-mix(in srgb, var(--dashboard-accent) 52%, var(--dashboard-border) 48%)"
          : "var(--dashboard-border)",
        background: active
          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent) 12%, var(--dashboard-panel) 88%) 0%, color-mix(in srgb, var(--dashboard-accent) 6%, var(--dashboard-panel-soft) 94%) 100%)"
          : "var(--dashboard-panel)",
        boxShadow: active
          ? "0 0 0 1px color-mix(in srgb, var(--dashboard-accent) 16%, transparent)"
          : "none",
        color: "var(--dashboard-text)",
        cursor: "pointer",
        transition:
          "background 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="inline-flex items-center justify-center rounded-lg"
          style={{
            width: 32,
            height: 32,
            background: active
              ? "color-mix(in srgb, var(--dashboard-accent) 16%, transparent)"
              : "color-mix(in srgb, var(--dashboard-text) 8%, transparent)",
            color: active ? "var(--dashboard-accent)" : "var(--dashboard-muted-strong)",
            flexShrink: 0,
          }}
        >
          {icon}
        </span>

        {active ? (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase"
            style={{
              background:
                "color-mix(in srgb, var(--dashboard-accent) 14%, transparent)",
              color: "var(--dashboard-accent)",
              letterSpacing: "0.06em",
            }}
          >
            <Check size={12} />
            Selected
          </span>
        ) : null}
      </div>

      <div className="grid gap-1">
        <span
          className="text-sm font-semibold"
          style={{ color: "var(--dashboard-text)" }}
        >
          {label}
        </span>
        <span
          className="text-xs"
          style={{ color: "var(--dashboard-muted)", lineHeight: 1.45 }}
        >
          {description}
        </span>
      </div>

      <span
        className="text-[11px]"
        style={{ color: "var(--dashboard-muted-strong)", lineHeight: 1.45 }}
      >
        {helper}
      </span>
    </button>
  );
}

function WebhookMetricRow({
  label,
  value,
  icon,
  iconColor,
  secret,
  revealed,
  onToggleSecret,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  iconColor?: string;
  secret?: boolean;
  revealed?: boolean;
  onToggleSecret?: () => void;
  onCopy?: () => void;
  copied?: boolean;
}) {
  const displayValue =
    secret && !revealed ? "•".repeat(Math.max(12, value.length)) : value;

  return (
    <div
      className="grid gap-2"
      style={{
        padding: "16px 24px",
        background: "var(--dashboard-panel)",
        minWidth: 0,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center justify-center rounded-md"
          style={{
            width: 26,
            height: 26,
            background: `color-mix(in srgb, ${iconColor || "var(--dashboard-accent)"} 10%, transparent)`,
            color: iconColor || "var(--dashboard-accent)",
            flexShrink: 0,
          }}
        >
          {icon}
        </span>
        <span
          className="text-[11px] font-bold uppercase tracking-wider"
          style={{ color: "var(--dashboard-muted)", letterSpacing: "0.08em" }}
        >
          {label}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <code
          className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap rounded-lg border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
            color: "var(--dashboard-text)",
          }}
        >
          {displayValue}
        </code>

        {secret && onToggleSecret ? (
          <button
            type="button"
            onClick={onToggleSecret}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border"
            style={{
              borderColor: "var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}

        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border"
            style={{
              borderColor: "var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
              color: copied
                ? "var(--dashboard-accent)"
                : "var(--dashboard-muted-strong)",
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        ) : null}
      </div>
    </div>
  );
}
