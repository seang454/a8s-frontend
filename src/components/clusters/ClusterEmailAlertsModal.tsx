"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, Plus, X, Send, Loader2, Bell, CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ViewportPortal } from "@/components/ui/viewport-portal";

export type ClusterAlertTarget = {
  clusterId?: string | null;
  workspaceId?: string | null;
  clusterName: string;
  clusterMode: "FULL_BOOTSTRAPPED" | "FRESH_K8S" | "IMPORTED_BYOC" | "WORKSPACE_DEFAULT";
};

type AlertSettingsForm = {
  emailEnabled: boolean;
  recipientEmails: string[];
  alertOnDisconnect: boolean;
  alertOnNodeUnhealthy: boolean;
  alertOnPodCrash: boolean;
  alertOnMetricThreshold: boolean;
  alertOnLifecycle: boolean;
  cooldownMinutes: number;
  sendResolvedEmail: boolean;
  isClusterOverride: boolean;
};

const DEFAULT_FORM: AlertSettingsForm = {
  emailEnabled: true,
  recipientEmails: [],
  alertOnDisconnect: true,
  alertOnNodeUnhealthy: true,
  alertOnPodCrash: true,
  alertOnMetricThreshold: true,
  alertOnLifecycle: true,
  cooldownMinutes: 15,
  sendResolvedEmail: true,
  isClusterOverride: false,
};

type ClusterEmailAlertsModalProps = {
  target: ClusterAlertTarget | null;
  onClose: () => void;
};

export function ClusterEmailAlertsModal({ target, onClose }: ClusterEmailAlertsModalProps) {
  const [form, setForm] = useState<AlertSettingsForm>(DEFAULT_FORM);
  const [emailInput, setEmailInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [scope, setScope] = useState<"CLUSTER" | "WORKSPACE">("CLUSTER");

  const wsSegment = target?.workspaceId?.trim() || "current";
  const hasCluster = Boolean(target?.clusterId);

  const loadSettings = useCallback(async () => {
    if (!target) return;
    setLoading(true);
    try {
      const url = hasCluster
        ? `/api/notifications/cluster-alerts/workspace/${wsSegment}/cluster/${target.clusterId}`
        : `/api/notifications/cluster-alerts/workspace/${wsSegment}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        setForm(DEFAULT_FORM);
        return;
      }
      const data = await res.json();
      const record = Array.isArray(data)
        ? data.find((r: Record<string, unknown>) => !r.clusterId) || data[0]
        : data;
      if (record) {
        setForm({
          emailEnabled: Boolean(record.emailEnabled),
          recipientEmails: Array.isArray(record.recipientEmails) ? record.recipientEmails : [],
          alertOnDisconnect: record.alertOnDisconnect ?? true,
          alertOnNodeUnhealthy: record.alertOnNodeUnhealthy ?? true,
          alertOnPodCrash: record.alertOnPodCrash ?? true,
          alertOnMetricThreshold: record.alertOnMetricThreshold ?? true,
          alertOnLifecycle: record.alertOnLifecycle ?? true,
          cooldownMinutes: Number(record.cooldownMinutes) || 15,
          sendResolvedEmail: record.sendResolvedEmail ?? true,
          isClusterOverride: Boolean(record.isClusterOverride),
        });
      } else {
        setForm(DEFAULT_FORM);
      }
    } catch {
      setForm(DEFAULT_FORM);
    } finally {
      setLoading(false);
    }
  }, [target, hasCluster, wsSegment]);

  useEffect(() => {
    if (!target) return;
    setScope(target.clusterId ? "CLUSTER" : "WORKSPACE");
    setEmailInput("");
    void loadSettings();
  }, [target, loadSettings]);

  if (!target) return null;

  const addEmail = () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!form.recipientEmails.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        recipientEmails: [...prev.recipientEmails, trimmed],
      }));
    }
    setEmailInput("");
  };

  const removeEmail = (email: string) => {
    setForm((prev) => ({
      ...prev,
      recipientEmails: prev.recipientEmails.filter((e) => e !== email),
    }));
  };

  const handleSave = async () => {
    const pending = emailInput.trim().toLowerCase();
    let emails = [...form.recipientEmails];
    if (pending && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pending) && !emails.includes(pending)) {
      emails.push(pending);
      setEmailInput("");
    }
    if (form.emailEnabled && emails.length === 0) {
      toast.error("Add at least one recipient email address when Email Alerts are enabled.");
      return;
    }

    setSaving(true);
    try {
      const saveAsCluster = hasCluster && scope === "CLUSTER";
      const url = saveAsCluster
        ? `/api/notifications/cluster-alerts/workspace/${wsSegment}/cluster/${target.clusterId}`
        : `/api/notifications/cluster-alerts/workspace/${wsSegment}`;
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailEnabled: form.emailEnabled,
          recipientEmails: emails,
          alertOnDisconnect: form.alertOnDisconnect,
          alertOnNodeUnhealthy: form.alertOnNodeUnhealthy,
          alertOnPodCrash: form.alertOnPodCrash,
          alertOnMetricThreshold: form.alertOnMetricThreshold,
          alertOnLifecycle: form.alertOnLifecycle,
          cooldownMinutes: form.cooldownMinutes,
          sendResolvedEmail: form.sendResolvedEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to save email alert settings.");
        return;
      }
      setForm((prev) => ({
        ...prev,
        recipientEmails: emails,
        isClusterOverride: saveAsCluster,
      }));
      toast.success(
        saveAsCluster
          ? `Saved email alerts for ${target.clusterName}.`
          : "Saved workspace default email alerts for all clusters."
      );
      onClose();
    } catch {
      toast.error("Failed to save email alert settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetOverride = async () => {
    if (!target.clusterId) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/notifications/cluster-alerts/workspace/${wsSegment}/cluster/${target.clusterId}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error("Failed to reset cluster override.");
        return;
      }
      toast.success("Reverted cluster to Workspace Default email alerts.");
      await loadSettings();
    } catch {
      toast.error("Failed to reset cluster override.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    const testRecipient = emailInput.trim() || form.recipientEmails[0];
    if (!testRecipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testRecipient)) {
      toast.error("Enter or add a valid email address first to send a test alert.");
      return;
    }
    setTesting(true);
    try {
      const res = await fetch("/api/notifications/cluster-alerts/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toEmail: testRecipient,
          clusterName: target.clusterName,
          clusterMode: target.clusterMode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to send test email.");
        return;
      }
      toast.success(`Test alert email sent to ${testRecipient}!`);
    } catch {
      toast.error("Failed to send test email.");
    } finally {
      setTesting(false);
    }
  };

  const modeLabel =
    target.clusterMode === "FULL_BOOTSTRAPPED"
      ? "Full Bootstrapped"
      : target.clusterMode === "FRESH_K8S"
        ? "Fresh K8s"
        : target.clusterMode === "IMPORTED_BYOC"
          ? "Imported / BYOC"
          : "All Workspace Clusters";

  return (
    <ViewportPortal>
      <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-slate-900/25 dark:bg-black/60 backdrop-blur-[6px] p-4">
        <div className="relative w-full max-w-xl max-h-[90vh] overflow-hidden rounded-[26px] a8s-glass-panel a8s-dot-grid-surface p-6 flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="a8s-glass-elevated w-10 h-10 rounded-full flex items-center justify-center text-primary shrink-0">
                <Mail size={18} />
              </div>
              <div>
                <h3 className="text-[18px] font-bold text-content m-0">
                  Email Alerts — {target.clusterName}
                </h3>
                <p className="text-[13px] text-muted m-0 mt-0.5">
                  {modeLabel} · Centralized email delivery via A8S Notification Service
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="a8s-form-close-btn" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 size={16} className="animate-spin text-primary" />
              Loading email alert settings...
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {/* Scope selector when opened from a specific cluster */}
              {hasCluster && (
                <div className="a8s-glass-subcard rounded-[16px] p-3 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setScope("CLUSTER")}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        scope === "CLUSTER"
                          ? "bg-primary text-white"
                          : "text-muted hover:text-content"
                      }`}
                    >
                      This Cluster Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setScope("WORKSPACE")}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        scope === "WORKSPACE"
                          ? "bg-primary text-white"
                          : "text-muted hover:text-content"
                      }`}
                    >
                      Workspace Default (All Clusters)
                    </button>
                  </div>
                  {form.isClusterOverride && (
                    <button
                      type="button"
                      onClick={() => void handleResetOverride()}
                      disabled={saving}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-content cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      Reset to Default
                    </button>
                  )}
                </div>
              )}

              {/* Master toggle */}
              <label className="a8s-glass-subcard rounded-[16px] p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Bell size={16} className="text-primary" />
                  <div>
                    <div className="text-sm font-bold text-content">Enable Email Alerts</div>
                    <div className="text-[13px] text-muted">
                      Receive instant alerts for Full Bootstrapped, Fresh, and Imported / BYOC clusters
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.emailEnabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, emailEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-primary cursor-pointer"
                />
              </label>

              {/* Recipient Emails */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-content">Recipient Email(s)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addEmail();
                      }
                    }}
                    placeholder="you@company.com (press Enter or Add)"
                    className="a8s-form-input flex-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addEmail}
                    className="a8s-btn-glass px-3 py-2 text-xs shrink-0"
                  >
                    <Plus size={13} />
                    Add
                  </button>
                </div>

                {form.recipientEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {form.recipientEmails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-2.5 py-1 text-[11px] font-medium text-content"
                      >
                        {email}
                        <button
                          type="button"
                          onClick={() => removeEmail(email)}
                          className="text-muted hover:text-rose-500 cursor-pointer"
                          aria-label={`Remove ${email}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Alert Triggers */}
              <div className="a8s-glass-subcard rounded-[16px] p-4 space-y-3">
                <div className="text-sm font-bold text-content mb-1">Alert Triggers</div>
                {[
                  {
                    key: "alertOnDisconnect" as const,
                    label: "Agent Offline / Cluster Disconnected",
                    desc: "Alerts if a8s-agent disconnects for more than 60s (all cluster types)",
                  },
                  {
                    key: "alertOnNodeUnhealthy" as const,
                    label: "Node Unhealthy (NotReady / Disk / Memory Pressure)",
                    desc: "Detects failing or pressured Kubernetes nodes via agent tunnel",
                  },
                  {
                    key: "alertOnPodCrash" as const,
                    label: "Pod CrashLoopBackOff / OOMKilled / ImagePullBackOff",
                    desc: "Detects crashing containers across all namespaces",
                  },
                  {
                    key: "alertOnMetricThreshold" as const,
                    label: "High Node CPU / Memory Usage (>= 85%)",
                    desc: "Evaluates node resource usage when Metrics API / Alloy is available",
                  },
                  {
                    key: "alertOnLifecycle" as const,
                    label: "Bootstrap & Lifecycle Failures",
                    desc: "Notifies when cluster bootstrap fails or cluster becomes degraded",
                  },
                ].map((item) => (
                  <label key={item.key} className="flex items-start justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-content">{item.label}</div>
                      <div className="text-[13px] text-muted">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={form[item.key]}
                      onChange={(e) => setForm((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                      className="mt-0.5 h-4 w-4 accent-primary cursor-pointer shrink-0"
                    />
                  </label>
                ))}
              </div>

              {/* Cooldown & Recovery */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="a8s-glass-subcard rounded-[16px] p-3.5">
                  <label className="block text-xs font-bold text-content mb-1.5">
                    Anti-Spam Cooldown
                  </label>
                  <select
                    value={form.cooldownMinutes}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, cooldownMinutes: Number(e.target.value) }))
                    }
                    className="a8s-form-input w-full text-xs"
                  >
                    <option value={5}>5 minutes</option>
                    <option value={15}>15 minutes (Recommended)</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>60 minutes</option>
                  </select>
                </div>

                <label className="a8s-glass-subcard rounded-[16px] p-3.5 flex items-center justify-between gap-2 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-content">Send Resolved Email</div>
                    <div className="text-[11px] text-muted">Notify when issue recovers</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.sendResolvedEmail}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sendResolvedEmail: e.target.checked }))
                    }
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-[var(--app-border)]">
            <button
              type="button"
              onClick={() => void handleSendTest()}
              disabled={testing || loading}
              className="a8s-btn-glass px-4 py-2 text-[13px] disabled:opacity-50"
            >
              {testing ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} className="text-primary" />}
              Send Test Email
            </button>

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="a8s-btn-glass px-4 py-2 text-[13px]">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving || loading}
                className="a8s-btn-primary px-4.5 py-2 text-[13px] disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                Save Alert Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </ViewportPortal>
  );
}
