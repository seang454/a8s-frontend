"use client";

import { useEffect, useState } from "react";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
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
  GitBranch,
  Tag,
  Power,
} from "lucide-react";
import { toast } from "sonner";
import {
  configureLiveMicroserviceWebhook,
  configureLiveMonolithWebhook,
  fetchLiveMonolithRepositoryBranches,
  updateLiveMonolithAutoDeploy,
} from "@/lib/live-project-client";

import type {
  GitRepositoryBranchRecord,
  LiveMonolithWebhookRecord,
  MonolithAutoDeployTrigger,
} from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type WebhookProjectKind = "monolith" | "microservices";

type WebhookSettingsCardProps = {
  kind?: WebhookProjectKind;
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
  kind = "monolith",
  projectId,
  projectName,
  webhook,
  autoDeployEnabled,
  autoDeployBranch,
  autoDeployTrigger,
  releaseTagPattern,
  onRefresh,
}: WebhookSettingsCardProps) {
  const { t } = useDashboardI18n();
  const [configuring, setConfiguring] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [selectedTrigger, setSelectedTrigger] = useState<MonolithAutoDeployTrigger>(
    kind === "monolith"
      ? webhook?.autoDeployTrigger || autoDeployTrigger || "BRANCH"
      : "BRANCH",
  );
  const [branchValue, setBranchValue] = useState(
    webhook?.branch || autoDeployBranch || "main",
  );
  const [branchOptions, setBranchOptions] = useState<GitRepositoryBranchRecord[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(kind === "monolith");
  const [branchesError, setBranchesError] = useState<string | null>(null);
  const [tagPatternValue, setTagPatternValue] = useState(
    webhook?.releaseTagPattern || releaseTagPattern || "",
  );

  const isMonolith = kind === "monolith";

  useEffect(() => {
    let cancelled = false;

    if (!isMonolith) {
      return () => {
        cancelled = true;
      };
    }

    const loadBranches = async () => {
      await Promise.resolve();

      if (cancelled) {
        return;
      }

      setBranchOptions([]);
      setBranchesLoading(true);
      setBranchesError(null);

      fetchLiveMonolithRepositoryBranches(projectId)
        .then((result) => {
        if (cancelled) {
          return;
        }

        if (result.ok && result.data) {
          const branches = result.data;
          setBranchOptions(branches);
          setBranchValue((current) => {
            const cleanCurrent = current.trim();
            if (branches.some((branch) => branch.name === cleanCurrent)) {
              return cleanCurrent;
            }

            const preferredBranch = webhook?.branch || autoDeployBranch;
            if (branches.some((branch) => branch.name === preferredBranch)) {
              return preferredBranch;
            }

            return branches[0]?.name || cleanCurrent || "main";
          });
          return;
        }

        setBranchOptions([]);
        setBranchesError(result.message || "Could not load repository branches.");
      })
      .catch(() => {
        if (!cancelled) {
          setBranchOptions([]);
          setBranchesError("Could not load repository branches.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBranchesLoading(false);
        }
        });
    };

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, [
    autoDeployBranch,
    isMonolith,
    projectId,
    webhook?.branch,
  ]);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error(translateNow("Failed to copy"));
    }
  };

  const handleConfigure = async () => {
    const cleanBranch = branchValue.trim();
    if (!cleanBranch) {
      toast.error(translateNow("Branch is required"));
      return;
    }

    setConfiguring(true);
    try {
      const result = isMonolith && selectedTrigger === "POLLING"
        ? await updateLiveMonolithAutoDeploy(projectId, {
            enabled: true,
            branch: cleanBranch,
            autoDeployTrigger: "POLLING",
            releaseTagPattern: "",
          })
        : isMonolith
        ? await configureLiveMonolithWebhook(projectId, {
            name: `${projectName}-webhook`,
            branch: cleanBranch,
            autoDeployEnabled: true,
            autoDeployTrigger: selectedTrigger,
            releaseTagPattern:
              selectedTrigger === "RELEASE" ? tagPatternValue.trim() : "",
          })
        : await configureLiveMicroserviceWebhook(projectId, {
            name: `${projectName}-webhook`,
            branch: cleanBranch,
            autoDeployEnabled: true,
          });

      if (result.ok) {
        toast.success(
          selectedTrigger === "POLLING"
            ? translateNow("Auto deploy polling enabled")
            : selectedTrigger === "RELEASE"
            ? translateNow("Release webhook configured successfully")
            : translateNow("Branch webhook configured successfully"),
        );
        onRefresh();
      } else {
        toast.error(result.message || translateNow("Failed to configure webhook"));
      }
    } catch {
      toast.error(translateNow("An error occurred"));
    } finally {
      setConfiguring(false);
    }
  };

  const webhookUrl = selectedTrigger === "POLLING"
    ? "Not required"
    : webhook?.webhook?.url || "Not configured";
  const webhookSecret = selectedTrigger === "POLLING"
    ? "Not required"
    : webhook?.webhook?.secret || "Unavailable";
  const expectedEvents = selectedTrigger === "POLLING"
    ? "Every 5 minutes"
    : selectedTrigger === "RELEASE"
      ? webhook?.repoProvider === "gitlab"
        ? "release, tag_push"
        : "release"
      : "push";
  const webhookEvents =
    webhook?.autoDeployTrigger === selectedTrigger && webhook?.webhook?.events
      ? webhook.webhook.events
      : expectedEvents;
  const isConfigured = Boolean(webhook?.webhookConfigured);
  const currentAutoDeployEnabled = webhook?.autoDeployEnabled ?? autoDeployEnabled;
  const isActive = currentAutoDeployEnabled
    && (selectedTrigger === "POLLING" || isConfigured);
  const actionLabel =
    selectedTrigger === "POLLING"
      ? currentAutoDeployEnabled && webhook?.autoDeployTrigger === "POLLING"
        ? "Update Auto Deploy"
        : "Enable Auto Deploy"
      : selectedTrigger === "RELEASE"
      ? isConfigured
        ? "Update Release Webhook"
        : "Create Release Webhook"
      : isConfigured
        ? "Update Branch Webhook"
        : "Create Branch Webhook";
  const cleanBranchValue = branchValue.trim();
  const branchSelectOptions = branchOptions.length > 0
    ? branchOptions
    : cleanBranchValue
      ? [
          {
            name: cleanBranchValue,
            commitSha: null,
            protectedBranch: false,
          },
        ]
      : [];
  const selectedBranchOptionValue = branchSelectOptions.some((branch) => branch.name === branchValue)
    ? branchValue
    : branchSelectOptions[0]?.name || branchValue;
  const shouldShowBranchSelect = isMonolith && (branchesLoading || branchSelectOptions.length > 0);
  const branchStatusMessage = branchesLoading
    ? "Loading branches..."
    : branchesError
      ? branchSelectOptions.length > 0
        ? "Showing saved branch only because the branch list is unavailable."
        : "Could not load repository branches."
      : null;

  return (
    <div className="grid gap-6" style={{ minWidth: 0 }}>
      {/* ─── Header card ─── */}
      <div className="a8s-glass-card rounded-2xl grid gap-0 overflow-hidden">
        {/* Card header */}
        <div
          className="flex items-center justify-between gap-4 flex-wrap"
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid var(--app-border)",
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
                  "var(--app-surface-strong)",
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
                  fontSize: 16,
                  color: "var(--dashboard-text)",
                  letterSpacing: 0,
                }}
              >
                {t("Webhook Integration")}
              </h3>
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted)", fontSize: 14 }}
              >
                {t("Auto-deploy from repository events")}
              </span>
            </div>
          </div>
          {isActive && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold"
              style={{
                background:
                  "var(--success-bg)",
                color: "var(--success-fg)",
                border:
                  "1px solid color-mix(in srgb, #34d399 22%, transparent)",
                boxShadow:
                  "none",
              }}
            >
              <Radio size={10} strokeWidth={3} />
              {t("Active")}
            </span>
          )}
        </div>

        {/* Controls area */}
        <div
          className="grid gap-4"
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid var(--app-border)",
          }}
        >
          {isMonolith && (
            <div
              className="a8s-glass-tray rounded-full p-1 grid gap-1.5"
              style={{
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              }}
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
              <WebhookModeButton
                active={selectedTrigger === "POLLING"}
                icon={<Power size={15} />}
                label={t("Auto Deploy")}
                onClick={() => setSelectedTrigger("POLLING")}
              />
            </div>
          )}

          <label className="grid gap-1.5">
            <span
              className="text-sm font-semibold "
              style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
            >
              {selectedTrigger === "POLLING"
                ? t("Branch to Poll")
                : selectedTrigger === "RELEASE"
                  ? t("Default Branch")
                  : "Branch"}
            </span>
            {shouldShowBranchSelect ? (
              <SearchableSelect
                value={selectedBranchOptionValue}
                onChange={(val) => setBranchValue(val)}
                disabled={branchesLoading && branchSelectOptions.length === 0}
                placeholder={branchesLoading && branchSelectOptions.length === 0 ? t("Loading branches...") : t("Select branch...")}
                searchPlaceholder={t("Search branch...")}
                options={
                  branchesLoading && branchSelectOptions.length === 0
                    ? [{ value: branchValue, label: "Loading branches..." }]
                    : branchSelectOptions.map((branch) => ({
                        value: branch.name,
                        label: branch.name,
                        badge: branch.protectedBranch ? "Protected" : undefined,
                      }))
                }
              />
            ) : (
              <input
                value={branchValue}
                onChange={(event) => setBranchValue(event.target.value)}
                className="a8s-form-input text-sm"
              />
            )}
            {isMonolith && branchStatusMessage && (
              <span
                className="text-sm"
                style={{
                  color:
                    branchesError && branchSelectOptions.length === 0
                      ? "#fb7185"
                      : "var(--dashboard-muted)",
                  letterSpacing: 0,
                }}
              >
                {t(branchStatusMessage)}
              </span>
            )}
          </label>

          {isMonolith && selectedTrigger === "RELEASE" && (
            <label className="grid gap-1.5">
              <span
                className="text-sm font-semibold "
                style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
              >
                {t("Release Tag Pattern")}
              </span>
              <input
                value={tagPatternValue}
                onChange={(event) => setTagPatternValue(event.target.value)}
                placeholder="v*"
                className="a8s-form-input text-sm"
              />
            </label>
          )}
        </div>

        {/* Metrics area */}
        <div
          className="grid divide-y divide-[var(--app-border)]"
          style={{
            gridTemplateColumns: "1fr",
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
            iconColor="var(--success-fg)"
            secret={selectedTrigger !== "POLLING"}
            revealed={secretRevealed}
            onToggleSecret={() => setSecretRevealed(!secretRevealed)}
            onCopy={selectedTrigger === "POLLING" ? undefined : () => handleCopy(webhookSecret, "secret")}
            copied={copiedField === "secret"}
          />
        </div>

        {/* Action button */}
        <div className="grid gap-2" style={{ padding: "16px 24px 20px" }}>
          <button
            onClick={handleConfigure}
            disabled={configuring}
            className="a8s-btn-primary w-full h-9 text-[13px] disabled:opacity-50"
            style={{
              cursor: configuring ? "wait" : "pointer",
            }}
          >
            {configuring ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : selectedTrigger === "POLLING" ? (
              <Power size={17} strokeWidth={2} />
            ) : (
              <Settings2 size={17} strokeWidth={2} />
            )}
            {configuring ? t("Saving...") : t(actionLabel)}
          </button>
        </div>
      </div>
    </div>
  );
}

function WebhookModeButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-all cursor-pointer ${
        active
          ? "a8s-glass-elevated text-[var(--primary)]"
          : "border border-transparent bg-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
      }`}
    >
      {icon}
      {t(label)}
    </button>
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
  const { t } = useDashboardI18n();
  return (
    <div
      className="grid gap-2 transition-colors hover:bg-[var(--glass-tray-bg)]/40"
      style={{
        padding: "16px 24px",
        minWidth: 0,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center justify-center rounded-xl"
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
          className="text-sm font-semibold"
          style={{ color: "var(--dashboard-muted)", letterSpacing: 0 }}
        >
          {t(label)}
        </span>
      </div>
      <div
        className="a8s-glass-tray flex items-center gap-2 rounded-xl"
        style={{
          padding: "8px 12px",
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        <span
          className="text-sm font-medium truncate flex-1 font-mono"
          style={{
            minWidth: 0,
            color: "var(--dashboard-text)",
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          {secret && !revealed ? "••••••••••••••••" : t(value)}
        </span>
        <span className="flex items-center gap-0.5" style={{ flexShrink: 0 }}>
          {onCopy && (
            <button
              onClick={onCopy}
              className="inline-flex items-center justify-center rounded-full"
              style={{
                width: 28,
                height: 28,
                border: "none",
                background: copied
                  ? "color-mix(in srgb, #34d399 12%, transparent)"
                  : "transparent",
                color: copied ? "var(--success-fg)" : "var(--dashboard-muted)",
                cursor: "pointer",
                transition: "background 180ms ease-out, color 180ms ease-out",
              }}
              title={copied ? t("Copied!") : t("Copy to clipboard")}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          )}
          {secret && onToggleSecret && (
            <button
              onClick={onToggleSecret}
              className="inline-flex items-center justify-center rounded-full"
              style={{
                width: 28,
                height: 28,
                border: "none",
                background: "transparent",
                color: "var(--dashboard-muted)",
                cursor: "pointer",
                transition: "color 180ms ease-out",
              }}
              title={revealed ? t("Hide secret") : t("Show secret")}
            >
              {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
