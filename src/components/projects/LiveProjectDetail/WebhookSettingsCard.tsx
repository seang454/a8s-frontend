"use client";

import { useState } from "react";
import { 
  ShieldCheck, 
  Settings2, 
  LoaderCircle,
  Copy,
  Check,
  Link2,
  Webhook,
  Radio,
  Eye,
  EyeOff,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { configureLiveMonolithWebhook } from "@/lib/live-project-client";
import { borderRadius } from "@/styles/border";

import type {
  LiveMonolithWebhookRecord,
  MonolithAutoDeployTrigger,
} from "@/types/live-project";

type WebhookSettingsCardProps = {
  projectId: string;
  projectName: string;
  webhook: LiveMonolithWebhookRecord | null;
  autoDeployEnabled: boolean;
  autoDeployBranch: string;
  autoDeployTrigger: MonolithAutoDeployTrigger | null;
  releaseTagPattern: string;
  onRefresh: () => void;
};

export function WebhookSettingsCard({
  projectId,
  projectName,
  webhook,
  autoDeployEnabled,
  autoDeployBranch,
  autoDeployTrigger,
  releaseTagPattern,
  onRefresh,
}: WebhookSettingsCardProps) {
  const [configuring, setConfiguring] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleConfigure = async () => {
    setConfiguring(true);
    try {
      const result = await configureLiveMonolithWebhook(projectId, {
        name: `${projectName}-webhook`,
        branch: autoDeployBranch,
        autoDeployEnabled,
        autoDeployTrigger: autoDeployTrigger || "BRANCH",
        releaseTagPattern,
      });

      if (result.ok) {
        toast.success("Webhook configured successfully");
        onRefresh();
      } else {
        toast.error(result.message || "Failed to configure webhook");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setConfiguring(false);
    }
  };

  const webhookUrl = webhook?.webhook?.url || "Not configured";
  const webhookSecret = webhook?.webhook?.secret || "Unavailable";
  const webhookEvents = webhook?.webhook?.events || "push, release";
  const isConfigured = webhook?.webhookConfigured;

  return (
    <div className="grid gap-6" style={{ minWidth: 0 }}>
      {/* ─── Header card ─── */}
      <div
        className="rounded-2xl border grid gap-0 overflow-hidden"
        style={{
          borderColor: "var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow:
            "0 1px 3px var(--dashboard-shadow), 0 8px 24px color-mix(in srgb, var(--dashboard-shadow) 60%, transparent)",
        }}
      >
        {/* Card header */}
        <div
          className="flex items-center justify-between gap-4 flex-wrap"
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
                className="type-body-strong m-0"
                style={{
                  fontSize: 17,
                  color: "var(--dashboard-text)",
                  letterSpacing: "-0.01em",
                }}
              >
                Webhook Integration
              </h3>
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted)", fontSize: 13 }}
              >
                Auto-deploy from repository events
              </span>
            </div>
          </div>
          {isConfigured && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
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
          )}
        </div>

        {/* Metrics area */}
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
            onToggleSecret={() => setSecretRevealed(!secretRevealed)}
            onCopy={() => handleCopy(webhookSecret, "secret")}
            copied={copiedField === "secret"}
          />
        </div>

        {/* Action button */}
        <div style={{ padding: "16px 24px 20px" }}>
          <button
            onClick={handleConfigure}
            disabled={configuring}
            onMouseEnter={() => setButtonHovered(true)}
            onMouseLeave={() => setButtonHovered(false)}
            className="w-full flex items-center justify-center gap-2.5 font-semibold disabled:opacity-50"
            style={{
              height: 48,
              borderRadius: borderRadius.lg,
              border: "none",
              background: buttonHovered
                ? "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent) 100%, #000 8%) 0%, color-mix(in srgb, var(--dashboard-accent) 92%, #000 20%) 100%)"
                : "linear-gradient(135deg, var(--dashboard-accent) 0%, color-mix(in srgb, var(--dashboard-accent) 85%, #000 15%) 100%)",
              color: "#ffffff",
              fontSize: 14,
              letterSpacing: "0.01em",
              cursor: configuring ? "wait" : "pointer",
              boxShadow: buttonHovered
                ? "0 4px 16px color-mix(in srgb, var(--dashboard-accent) 35%, transparent), 0 1px 3px color-mix(in srgb, var(--dashboard-accent) 20%, transparent)"
                : "0 2px 8px color-mix(in srgb, var(--dashboard-accent) 20%, transparent), 0 1px 2px color-mix(in srgb, var(--dashboard-accent) 10%, transparent)",
              transform: buttonHovered ? "translateY(-1px)" : "translateY(0)",
              transition:
                "background 200ms ease, box-shadow 200ms ease, transform 200ms ease",
            }}
          >
            {configuring ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Settings2 size={17} strokeWidth={2} />
            )}
            {isConfigured ? "Update Webhook" : "Configure Webhook"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Metric row sub-component ─────────────────────────────────────────────────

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
  icon?: React.ReactNode;
  iconColor?: string;
  secret?: boolean;
  revealed?: boolean;
  onToggleSecret?: () => void;
  onCopy?: () => void;
  copied?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="grid gap-2"
      style={{
        padding: "16px 24px",
        background: hovered
          ? "color-mix(in srgb, var(--dashboard-panel) 98%, var(--dashboard-accent) 2%)"
          : "var(--dashboard-panel)",
        transition: "background 180ms ease",
        minWidth: 0,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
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
      <div
        className="flex items-center gap-2"
        style={{
          padding: "8px 12px",
          borderRadius: borderRadius.md,
          border: "1px solid var(--dashboard-border-soft)",
          background:
            "color-mix(in srgb, var(--dashboard-panel-soft) 60%, transparent)",
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        <span
          className="text-sm font-medium truncate flex-1 font-mono"
          style={{
            minWidth: 0,
            color: "var(--dashboard-text)",
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          {secret && !revealed ? "••••••••••••••••" : value}
        </span>
        <span className="flex items-center gap-0.5" style={{ flexShrink: 0 }}>
          {onCopy && (
            <button
              onClick={onCopy}
              className="inline-flex items-center justify-center rounded-md"
              style={{
                width: 28,
                height: 28,
                border: "none",
                background: copied
                  ? "color-mix(in srgb, #34d399 12%, transparent)"
                  : "transparent",
                color: copied ? "#34d399" : "var(--dashboard-muted)",
                cursor: "pointer",
                transition: "background 180ms ease, color 180ms ease",
              }}
              title={copied ? "Copied!" : "Copy to clipboard"}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          )}
          {secret && onToggleSecret && (
            <button
              onClick={onToggleSecret}
              className="inline-flex items-center justify-center rounded-md"
              style={{
                width: 28,
                height: 28,
                border: "none",
                background: "transparent",
                color: "var(--dashboard-muted)",
                cursor: "pointer",
                transition: "color 180ms ease",
              }}
              title={revealed ? "Hide secret" : "Show secret"}
            >
              {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
