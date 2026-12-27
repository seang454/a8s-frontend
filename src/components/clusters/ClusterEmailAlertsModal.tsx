"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mail, Plus, X, Send, Loader2, Bell, CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COOLDOWN_OPTIONS = [
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes (Recommended)" },
  { value: 30, label: "30 minutes" },
  { value: 60, label: "60 minutes" },
];

type ClusterEmailAlertsModalProps = {
  target: ClusterAlertTarget | null;
  onClose: () => void;
};

export function ClusterEmailAlertsModal({ target, onClose }: ClusterEmailAlertsModalProps) {
  const { t } = useDashboardI18n();
  const [form, setForm] = useState<AlertSettingsForm>(DEFAULT_FORM);
  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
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
    setEmailError(null);
    void loadSettings();
  }, [target, loadSettings]);

  if (!target) return null;

  // Say it at the field and take the person there, not in a corner toast.
  const showEmailError = (message: string) => {
    setEmailError(message);
    emailInputRef.current?.focus();
  };

  const addEmail = () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed) return;
    if (!EMAIL_PATTERN.test(trimmed)) {
      showEmailError("Please enter a valid email address.");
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
    const emails = [...form.recipientEmails];
    if (pending && !EMAIL_PATTERN.test(pending)) {
      showEmailError("Please enter a valid email address.");
      return;
    }
    if (pending && !emails.includes(pending)) {
      emails.push(pending);
      setEmailInput("");
    }
    if (form.emailEnabled && emails.length === 0) {
      showEmailError("Add at least one recipient email address when Email Alerts are enabled.");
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
        toast.error(data.message || translateNow("Failed to save email alert settings."));
        return;
      }
      setForm((prev) => ({
        ...prev,
        recipientEmails: emails,
        isClusterOverride: saveAsCluster,
      }));
      toast.success(
        saveAsCluster
          ? translateNow("Saved email alerts for {0}.", [target.clusterName])
          : translateNow("Saved workspace default email alerts for all clusters.")
      );
      onClose();
    } catch {
      toast.error(translateNow("Failed to save email alert settings."));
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
        toast.error(translateNow("Failed to reset cluster override."));
        return;
      }
      toast.success(translateNow("Reverted cluster to Workspace Default email alerts."));
      await loadSettings();
    } catch {
      toast.error(translateNow("Failed to reset cluster override."));
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    const testRecipient = emailInput.trim() || form.recipientEmails[0];
    if (!testRecipient) {
      showEmailError("Enter an email address to send the test to.");
      return;
    }
    if (!EMAIL_PATTERN.test(testRecipient)) {
      showEmailError("Please enter a valid email address.");
      return;
    }
    setEmailError(null);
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
        toast.error(data.message || translateNow("Failed to send test email."));
        return;
      }
      toast.success(translateNow("Test alert email sent to {0}!", [testRecipient]));
    } catch {
      toast.error(translateNow("Failed to send test email."));
    } finally {
      setTesting(false);
    }
  };

  // A saved value outside the presets still has to show in the field.
  const cooldownOptions = COOLDOWN_OPTIONS.some((option) => option.value === form.cooldownMinutes)
    ? COOLDOWN_OPTIONS
    : [...COOLDOWN_OPTIONS, { value: form.cooldownMinutes, label: "{0} minutes" }];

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
      <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-slate-900/25 dark:bg-black/60 p-4">
        <div className="relative w-full max-w-xl max-h-[90vh] overflow-hidden rounded-2xl a8s-glass-panel p-6 flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="a8s-glass-elevated w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0">
                <Mail size={18} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-content m-0">
                  {t("Email Alerts —")}{" "}{target.clusterName}
                </h3>
                <p className="text-[13px] text-muted m-0 mt-0.5">
                  {t(modeLabel)}{" "}{t("· Centralized email delivery via A8S Notification Service")}
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="a8s-form-close-btn" aria-label={t("Close")}>
              <X size={16} />
            </button>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 size={16} className="animate-spin text-primary" />
              {t("Loading email alert settings...")}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {/* Scope selector when opened from a specific cluster */}
              {hasCluster && (
                <div className="a8s-glass-subcard rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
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
                      {t("This Cluster Only")}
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
                      {t("Workspace Default (All Clusters)")}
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
                      {t("Reset to Default")}
                    </button>
                  )}
                </div>
              )}

              {/* Master toggle */}
              <label className="a8s-glass-subcard rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Bell size={16} className="text-primary" />
                  <div>
                    <div className="text-sm font-semibold text-content">{t("Enable Email Alerts")}</div>
                    <div className="text-[13px] text-muted">
                      {t("Receive instant alerts for Full Bootstrapped, Fresh, and Imported / BYOC clusters")}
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
                <label htmlFor="cluster-alert-email" className="block text-xs font-semibold text-content">{t("Recipient Email(s)")}</label>
                <div className="flex items-center gap-2">
                  <input
                    id="cluster-alert-email"
                    ref={emailInputRef}
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setEmailError(null);
                    }}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? "cluster-alert-email-error" : undefined}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addEmail();
                      }
                    }}
                    placeholder={t("you@company.com (press Enter or Add)")}
                    className={`a8s-form-input flex-1 text-xs ${emailError ? "!border-rose-500" : ""}`}
                  />
                  <button
                    type="button"
                    onClick={addEmail}
                    className="a8s-btn-glass px-3 py-2 text-xs shrink-0"
                  >
                    <Plus size={13} />
                    {t("Add")}
                  </button>
                </div>
                {emailError ? (
                  <p
                    id="cluster-alert-email-error"
                    role="alert"
                    className="m-0 text-xs text-rose-700 dark:text-rose-300"
                  >
                    {t(emailError)}
                  </p>
                ) : null}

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
                          aria-label={t("Remove {0}", [email])}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Alert Triggers */}
              <div className="a8s-glass-subcard rounded-xl p-4 space-y-3">
                <div className="text-sm font-semibold text-content mb-1">{t("Alert Triggers")}</div>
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
                      <div className="text-sm font-medium text-content">{t(item.label)}</div>
                      <div className="text-[13px] text-muted">{t(item.desc)}</div>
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
                <div className="a8s-glass-subcard rounded-xl p-3.5">
                  <label htmlFor="cluster-alert-cooldown" className="block text-xs font-semibold text-content mb-1.5">
                    {t("Anti-Spam Cooldown")}
                  </label>
                  <Select
                    value={String(form.cooldownMinutes)}
                    onValueChange={(value) =>
                      setForm((prev) => ({ ...prev, cooldownMinutes: Number(value) }))
                    }
                  >
                    <SelectTrigger id="cluster-alert-cooldown" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {cooldownOptions.map((option) => (
                        <SelectItem key={option.value} value={String(option.value)}>
                          {t(option.label, [option.value])}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <label className="a8s-glass-subcard rounded-xl p-3.5 flex items-center justify-between gap-2 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-content">{t("Send Resolved Email")}</div>
                    <div className="text-[11px] text-muted">{t("Notify when issue recovers")}</div>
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
              {t("Send Test Email")}
            </button>

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="a8s-btn-glass px-4 py-2 text-[13px]">
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving || loading}
                className="a8s-btn-primary px-4 py-2 text-[13px] disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                {t("Save Alert Settings")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ViewportPortal>
  );
}
