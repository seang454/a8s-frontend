"use client";

import { useState } from "react";
import { 
  ShieldCheck, 
  Rocket, 
  Settings2, 
  LoaderCircle,
  Copy,
  Check
} from "lucide-react";
import { toast } from "sonner";
import { configureLiveMonolithWebhook } from "@/lib/live-project-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

import type { LiveMonolithWebhookRecord } from "@/types/live-project";

type WebhookSettingsCardProps = {
  projectId: string;
  projectName: string;
  webhook: LiveMonolithWebhookRecord | null;
  autoDeployEnabled: boolean;
  autoDeployBranch: string;
  autoDeployTrigger: string | null;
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

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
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
        autoDeployTrigger: autoDeployTrigger as any,
        releaseTagPattern,
      });

      if (result.ok) {
        toast.success("Webhook configured successfully");
        onRefresh();
      } else {
        toast.error(result.message || "Failed to configure webhook");
      }
    } catch (err) {
      toast.error("An error occurred");
    } finally {
      setConfiguring(false);
    }
  };

  const webhookUrl = webhook?.webhook?.url || "Not configured";
  const webhookSecret = webhook?.webhook?.secret || "Unavailable";
  const webhookEvents = webhook?.webhook?.events || "push, release";

  return (
    <div 
      className="p-5 rounded-xl border border-(--dashboard-border) bg-panel grid gap-5"
      style={{
        background: "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="type-body-strong m-0" style={{ fontSize: 16 }}>
          Webhook Integration
        </h3>
        {webhook?.webhookConfigured && (
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[11px] font-bold uppercase tracking-wider border border-emerald-500/20">
            Active
          </span>
        )}
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        <WebhookMetric 
          label="Payload URL" 
          value={webhookUrl} 
          onCopy={() => handleCopy(webhookUrl, "url")}
          copied={copiedField === "url"}
        />
        <WebhookMetric 
          label="Events" 
          value={webhookEvents} 
          icon={<Rocket className="w-4 h-4" />}
        />
        <WebhookMetric 
          label="Secret" 
          value={webhookSecret} 
          secret
          revealed={secretRevealed}
          onToggleSecret={() => setSecretRevealed(!secretRevealed)}
          onCopy={() => handleCopy(webhookSecret, "secret")}
          copied={copiedField === "secret"}
          icon={<ShieldCheck className="w-4 h-4" />}
        />
      </div>

      <button
        onClick={handleConfigure}
        disabled={configuring}
        className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity font-medium disabled:opacity-50"
      >
        {configuring ? (
          <LoaderCircle className="w-4 h-4 animate-spin" />
        ) : (
          <Settings2 className="w-4 h-4" />
        )}
        {webhook?.webhookConfigured ? "Update Webhook" : "Configure Webhook"}
      </button>
    </div>
  );
}

function WebhookMetric({ 
  label, 
  value, 
  icon, 
  secret, 
  revealed, 
  onToggleSecret, 
  onCopy, 
  copied 
}: { 
  label: string; 
  value: string; 
  icon?: React.ReactNode; 
  secret?: boolean;
  revealed?: boolean;
  onToggleSecret?: () => void;
  onCopy?: () => void;
  copied?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
        {label}
      </span>
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-(--dashboard-border) bg-panel-soft/50">
        {icon || <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px]">W</div>}
        <span className="text-sm font-medium truncate flex-1 font-mono">
          {secret && !revealed ? "••••••••••••••••" : value}
        </span>
        {onCopy && (
          <button 
            onClick={onCopy}
            className="p-1 hover:bg-muted rounded transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
          </button>
        )}
        {secret && onToggleSecret && (
          <button 
            onClick={onToggleSecret}
            className="text-[10px] font-bold text-primary hover:underline ml-1"
          >
            {revealed ? "Hide" : "Show"}
          </button>
        )}
      </div>
    </div>
  );
}
