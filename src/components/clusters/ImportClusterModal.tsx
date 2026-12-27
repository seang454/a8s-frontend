"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { ClusterSetupProgress } from "@/components/clusters/ClusterSetupProgress";

import { useEffect, useState, type ChangeEvent, type DragEvent } from "react";
import {
  UploadCloud,
  X,
  Server,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Terminal,
  Check,
  ShieldCheck,
  Radio,
  FileCode,
  HardDrive,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export interface FreshClusterTarget {
  provisionedClusterId: string;
  clusterName: string;
  provider?: string;
  environment?: string;
}

interface ImportClusterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultWorkspaceId?: string;
  freshClusterTarget?: FreshClusterTarget | null;
}

type ImportMode = "AGENT" | "KUBECONFIG";
type StorageProviderType = "LOCAL_STORAGE" | "LONGHORN";
type MetricsModeType = "thanos_sidecar" | "remote_write";

interface AgentRegistration {
  id: string;
  name: string;
  status: string;
  agentToken: string;
  installCommand: string;
  manifestUrl: string;
}

interface AgentStatusData {
  clusterId: string;
  name: string;
  status: string;
  connected: boolean;
  apiServerEndpoint?: string;
  logs: string[];
}

export function ImportClusterModal({
  isOpen,
  onClose,
  onSuccess,
  defaultWorkspaceId = "e1f133bc-2236-476c-a81d-e59e9846b450",
  freshClusterTarget = null,
}: ImportClusterModalProps) {
  const { t } = useDashboardI18n();
  const [mode, setMode] = useState<ImportMode>("AGENT");
  const [clusterName, setClusterName] = useState("k8s-prod-cluster");
  const [apiServerEndpoint, setApiServerEndpoint] = useState("");
  const [kubeconfig, setKubeconfig] = useState("");
  const [provider, setProvider] = useState("BYOK");
  const [environment, setEnvironment] = useState("PRODUCTION");
  const [ingressDomain, setIngressDomain] = useState("seang.shop");
  const [storageProvider, setStorageProvider] = useState<StorageProviderType>("LOCAL_STORAGE");
  const [metricsMode, setMetricsMode] = useState<MetricsModeType>("thanos_sidecar");
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Agent onboarding state
  const [agentReg, setAgentReg] = useState<AgentRegistration | null>(null);
  const [agentStatus, setAgentStatus] = useState<AgentStatusData | null>(null);
  const [isTriggeringBootstrap, setIsTriggeringBootstrap] = useState(false);

  // Pre-fill when promoting a purchased Fresh K8s cluster into the Full Bootstrapped Platform list
  useEffect(() => {
    if (isOpen && freshClusterTarget) {
      setClusterName(freshClusterTarget.clusterName || "my-k8s-cluster");
      if (freshClusterTarget.provider) setProvider(freshClusterTarget.provider);
      if (freshClusterTarget.environment) setEnvironment(freshClusterTarget.environment);
    }
  }, [isOpen, freshClusterTarget]);

  // Poll agent status while waiting for connection/bootstrap
  useEffect(() => {
    // Once ready there is nothing left to wait for, and asking again would announce it again.
    if (!isOpen || !agentReg?.id || agentStatus?.status === "ACTIVE") return;

    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/clusters/${encodeURIComponent(agentReg.id)}/agent-status`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as AgentStatusData;
        if (cancelled) return;
        setAgentStatus(data);

        if (data.status === "ACTIVE") {
          toast.success(translateNow("Cluster \"{0}\" connected & bootstrapped!", [agentReg.name]));
          onSuccess?.();
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    poll();
    const interval = setInterval(poll, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isOpen, agentReg?.id, agentReg?.name, agentStatus?.status, onSuccess]);

  if (!isOpen) return null;

  const handleClose = () => {
    setAgentReg(null);
    setAgentStatus(null);
    setError(null);
    onClose();
  };

  const handleKubeconfigChange = (text: string) => {
    setKubeconfig(text);
    const match = text.match(/server:\s*(https?:\/\/[^\s]+)/i);
    if (match && match[1]) {
      setApiServerEndpoint(match[1].trim());
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleKubeconfigChange(content);
      toast.success(translateNow("Loaded {0}", [file.name]));
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleStartBootstrap = async () => {
    if (!agentReg?.id) return;
    setIsTriggeringBootstrap(true);
    setError(null);
    try {
      const response = await fetch(`/api/clusters/${encodeURIComponent(agentReg.id)}/bootstrap`, {
        method: "POST",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || "Failed to start bootstrap");
      }
      setAgentStatus(body as AgentStatusData);
      toast.success(translateNow("Bootstrap pipeline started!"));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start bootstrap.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsTriggeringBootstrap(false);
    }
  };

  const handleGenerateAgentCommand = async () => {
    if (!clusterName.trim()) {
      setError("Cluster Name is required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/clusters/agent-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspaceId.trim(),
          name: clusterName.trim(),
          provider,
          environment,
          defaultIngressDomain: ingressDomain.trim(),
          storageProvider,
          spokeMetricsMode: metricsMode,
          planTierTag: freshClusterTarget ? "SELL" : undefined,
          autoBootstrap: freshClusterTarget ? true : undefined,
        }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || `Failed with status: ${response.status}`);
      }

      if (freshClusterTarget?.provisionedClusterId && body?.id) {
        await fetch(
          `/api/provisioner/clusters/${encodeURIComponent(freshClusterTarget.provisionedClusterId)}/promote`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clusterId: body.id }),
          }
        ).catch(() => {});
      }

      setAgentReg(body as AgentRegistration);
      setAgentStatus({
        clusterId: body.id,
        name: body.name,
        status: body.status || "PENDING",
        connected: false,
        logs: ["Waiting for a8s-agent pod to connect..."],
      });
      toast.success(translateNow("Install command generated! Run it in your cluster."));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate agent command.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitKubeconfig = async () => {
    if (!kubeconfig.trim()) {
      setError("Please paste or upload your admin.conf / kubeconfig file.");
      return;
    }
    if (!apiServerEndpoint.trim()) {
      setError("Kubernetes API Server Endpoint is required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/clusters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspaceId.trim(),
          name: clusterName.trim(),
          provider,
          environment,
          apiServerEndpoint: apiServerEndpoint.trim(),
          kubeconfigEncrypted: kubeconfig,
          defaultIngressDomain: ingressDomain.trim(),
          storageProvider,
          spokeMetricsMode: metricsMode,
          planTierTag: freshClusterTarget ? "SELL" : undefined,
        }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || `Import failed with status: ${response.status}`);
      }

      if (freshClusterTarget?.provisionedClusterId && body?.id) {
        await fetch(
          `/api/provisioner/clusters/${encodeURIComponent(freshClusterTarget.provisionedClusterId)}/promote`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clusterId: body.id }),
          }
        ).catch(() => {});
      }

      toast.success(translateNow("Cluster \"{0}\" registered! Automated bootstrap initiated.", [clusterName]));
      onSuccess?.();
      handleClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to import cluster.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentStatus = agentStatus?.status || agentReg?.status || "PENDING";
  const isConnected = agentStatus?.connected || currentStatus === "BOOTSTRAPPING" || currentStatus === "ACTIVE";

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4 animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl a8s-glass-panel overflow-hidden max-h-[90vh] flex flex-col"
        style={{
          borderRadius: 16,
        }}
      >
        <FormGridBackdrop />
        {/* Header (Image 1 spacious rounded header with circular close button) */}
        <div
          className="relative z-10 flex items-center justify-between px-6 py-5 border-b shrink-0"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-semibold shrink-0"
              style={{
                background: "rgb(var(--primary-rgb) / 0.12)",
                color: "var(--primary)",
                border: "1px solid rgb(var(--primary-rgb) / 0.28)",
              }}
            >
              <Server size={20} />
            </div>
            <div>
              <h2 className="text-sm font-semibold m-0 tracking-tight" style={{ color: "var(--dashboard-text)" }}>
                {t("Import Kubernetes Cluster")}
              </h2>
              <p className="text-xs m-0 mt-0.5" style={{ color: "var(--dashboard-muted)" }}>
                {t("Connect any private or cloud cluster to run the automated bootstrap pipeline.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="a8s-form-close-btn shrink-0"
            aria-label={t("Close modal")}
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div
            className="relative z-10 mx-6 mt-4 p-3 rounded-xl text-xs flex items-center gap-2 shrink-0"
            style={{
              background: "rgba(225, 29, 72, 0.1)",
              border: "1px solid rgba(225, 29, 72, 0.22)",
              color: "#e11d48",
            }}
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{t(error)}</span>
          </div>
        )}

        <div className="relative z-10 space-y-4 overflow-y-auto px-6 py-5 flex-1 a8s-dropdown-scroll">
          {/* AGENT MODE - STEP 2: Show Install Command & Live Status */}
          {mode === "AGENT" && agentReg ? (
            <ClusterSetupProgress
              clusterId={agentReg.id}
              clusterName={agentReg.name}
              status={currentStatus}
              connected={isConnected}
              command={agentReg.installCommand}
              logs={agentStatus?.logs || []}
              longhornHost={
                storageProvider !== "LONGHORN" ? null : ingressDomain.trim() ? `longhorn.${ingressDomain.trim()}` : ""
              }
              onChanged={onSuccess}
            />
          ) : (
            <>
              {/* Section 1: Connection Method */}
              <div className="a8s-form-section space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="a8s-form-step-badge">1</span>
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {t("Connection Method")}
                  </h3>
                </div>

                <div
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-xl"
                  style={{
                    background: "rgb(var(--primary-rgb) / 0.06)",
                    border: "1px solid var(--form-section-border)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode("AGENT");
                      setError(null);
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-xs font-semibold transition cursor-pointer"
                    style={{
                      background: mode === "AGENT" ? "var(--form-input-bg)" : "transparent",
                      color: mode === "AGENT" ? "var(--dashboard-text)" : "var(--dashboard-muted)",
                      border:
                        mode === "AGENT"
                          ? "1px solid rgb(var(--primary-rgb) / 0.28)"
                          : "1px solid transparent",
                      boxShadow: mode === "AGENT" ? "0 2px 8px rgb(var(--app-shadow-rgb) / 0.06)" : "none",
                    }}
                  >
                    <Terminal size={14} style={{ color: mode === "AGENT" ? "var(--primary)" : undefined }} />
                    <span>{t("Agent Command")}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                      {t("Recommended")}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode("KUBECONFIG");
                      setError(null);
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-xs font-semibold transition cursor-pointer"
                    style={{
                      background: mode === "KUBECONFIG" ? "var(--form-input-bg)" : "transparent",
                      color: mode === "KUBECONFIG" ? "var(--dashboard-text)" : "var(--dashboard-muted)",
                      border:
                        mode === "KUBECONFIG"
                          ? "1px solid rgb(var(--primary-rgb) / 0.28)"
                          : "1px solid transparent",
                      boxShadow: mode === "KUBECONFIG" ? "0 2px 8px rgb(var(--app-shadow-rgb) / 0.06)" : "none",
                    }}
                  >
                    <FileCode size={14} style={{ color: mode === "KUBECONFIG" ? "var(--primary)" : undefined }} />
                    <span>{t("Direct Kubeconfig")}</span>
                  </button>
                </div>

                {mode === "AGENT" && (
                  <div
                    className="p-3.5 rounded-xl flex items-start gap-3"
                    style={{
                      background: "rgb(var(--primary-rgb) / 0.07)",
                      border: "1px solid rgb(var(--primary-rgb) / 0.18)",
                    }}
                  >
                    <ShieldCheck size={18} className="text-primary shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1" style={{ color: "var(--dashboard-text)" }}>
                      <div className="font-semibold">{t("Zero Open Ports & No Kubeconfig Upload")}</div>
                      <div style={{ color: "var(--dashboard-muted)" }}>
                        {t("Deploys a lightweight")}{" "}<code className="font-mono font-semibold">a8s-agent</code>{" "}{t("pod inside your cluster that connects outbound over HTTPS/WSS (port 443). Works behind home Wi-Fi, NAT, and firewalls.")}
                      </div>
                    </div>
                  </div>
                )}

                {mode === "KUBECONFIG" && (
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                        {t("Upload admin.conf or kubeconfig")}{" "}<span className="text-rose-700 dark:text-rose-300">*</span>
                      </label>
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className="border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5"
                        style={{
                          borderColor: isDragging ? "var(--primary)" : "var(--form-input-border)",
                          background: isDragging ? "rgb(var(--primary-rgb) / 0.08)" : "var(--form-input-bg)",
                        }}
                      >
                        <label className="cursor-pointer flex flex-col items-center gap-1">
                          <UploadCloud size={22} style={{ color: "var(--primary)" }} />
                          <span className="text-xs font-medium" style={{ color: "var(--dashboard-text)" }}>
                            {t("Click to browse or drop")}{" "}<code className="font-mono text-primary font-semibold">admin.conf</code>
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".conf,.yaml,.yml,text/plain"
                            onChange={handleFileUpload}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                          {t("Raw Kubeconfig Content")}
                        </label>
                        {apiServerEndpoint && (
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                            <CheckCircle2 size={12} />{" "}{t("Server endpoint detected")}
                          </span>
                        )}
                      </div>
                      <textarea
                        rows={4}
                        value={kubeconfig}
                        onChange={(e) => handleKubeconfigChange(e.target.value)}
                        placeholder="apiVersion: v1&#10;clusters:&#10;- cluster:&#10;    server: https://100.105.135.56:6443&#10;..."
                        className="a8s-form-input font-mono text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Cluster Details (Image 1 inputs + SearchableSelect dropdowns) */}
              <div className="a8s-form-section space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="a8s-form-step-badge">2</span>
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {t("Cluster Information")}
                  </h3>
                </div>

                <div className={`grid grid-cols-1 ${mode === "KUBECONFIG" ? "sm:grid-cols-2" : ""} gap-3.5`}>
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                      {t("Cluster Name")}{" "}<span className="text-rose-700 dark:text-rose-300">*</span>
                    </label>
                    <input
                      type="text"
                      value={clusterName}
                      onChange={(e) => setClusterName(e.target.value)}
                      placeholder={t("e.g. k8s-prod-cluster")}
                      className="a8s-form-input"
                    />
                  </div>
                  {mode === "KUBECONFIG" && (
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                        API Server Endpoint <span className="text-rose-700 dark:text-rose-300">*</span>
                      </label>
                      <input
                        type="text"
                        value={apiServerEndpoint}
                        onChange={(e) => setApiServerEndpoint(e.target.value)}
                        placeholder="https://100.105.135.56:6443"
                        className="a8s-form-input font-mono"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                      {t("Provider")}
                    </label>
                    <SearchableSelect
                      value={provider}
                      onChange={setProvider}
                      placeholder={t("Select provider...")}
                      searchPlaceholder={t("Search provider...")}
                      options={[
                        { value: "BYOK", label: "Custom / Bare Metal (BYOK)", description: "Self-hosted or private VM cluster" },
                        { value: "K3S", label: "K3s / Local", description: "Lightweight Kubernetes distribution" },
                        { value: "EKS", label: "Amazon EKS", description: "AWS Managed Kubernetes" },
                        { value: "GKE", label: "Google GKE", description: "Google Cloud Kubernetes Engine" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                      Environment
                    </label>
                    <SearchableSelect
                      value={environment}
                      onChange={setEnvironment}
                      placeholder={t("Select environment...")}
                      searchPlaceholder={t("Search environment...")}
                      options={[
                        { value: "PRODUCTION", label: "Production", badge: "Live" },
                        { value: "STAGING", label: "Staging", badge: "Pre-prod" },
                        { value: "DEV", label: "Development", badge: "Dev" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                      {t("Default Ingress Domain")}
                    </label>
                    <input
                      type="text"
                      value={ingressDomain}
                      onChange={(e) => setIngressDomain(e.target.value)}
                      placeholder="seang.shop"
                      className="a8s-form-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold mb-1.5" style={{ color: "var(--dashboard-text)" }}>
                    Workspace ID
                  </label>
                  <input
                    type="text"
                    value={workspaceId}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                    className="a8s-form-input font-mono text-xs"
                  />
                </div>
              </div>

              {/* Section 3: Persistent Volume Storage Provider */}
              <div className="a8s-form-section space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="a8s-form-step-badge">3</span>
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {t("Persistent Volume (PV) Storage Provider")}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStorageProvider("LOCAL_STORAGE")}
                    className="flex items-start gap-3 p-3.5 rounded-xl text-left transition-all cursor-pointer"
                    style={{
                      background: "var(--form-input-bg)",
                      border:
                        storageProvider === "LOCAL_STORAGE"
                          ? "1.5px solid var(--primary)"
                          : "1px solid var(--form-input-border)",
                      boxShadow: "none",
                    }}
                  >
                    <HardDrive
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{
                        color: storageProvider === "LOCAL_STORAGE" ? "var(--primary)" : "var(--dashboard-muted)",
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                          Local Path Storage
                        </span>
                        <span
                          className="text-[11px] px-2 py-0.5 rounded-full font-semibold"
                          style={{
                            background: "rgb(var(--primary-rgb) / 0.14)",
                            color: "var(--primary)",
                          }}
                        >
                          {t("Default")}
                        </span>
                      </div>
                      <p className="text-[11px] mt-1 mb-0 leading-snug" style={{ color: "var(--dashboard-muted)" }}>
                        {t("Maximum NVMe/SSD speed for databases. Best for DBaaS workloads.")}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStorageProvider("LONGHORN")}
                    className="flex items-start gap-3 p-3.5 rounded-xl text-left transition-all cursor-pointer"
                    style={{
                      background: "var(--form-input-bg)",
                      border:
                        storageProvider === "LONGHORN"
                          ? "1.5px solid var(--primary)"
                          : "1px solid var(--form-input-border)",
                      boxShadow: "none",
                    }}
                  >
                    <Layers
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{
                        color: storageProvider === "LONGHORN" ? "var(--primary)" : "var(--dashboard-muted)",
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                          Longhorn v1.13.0
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                          {t("Replicated")}
                        </span>
                      </div>
                      <p className="text-[11px] mt-1 mb-0 leading-snug" style={{ color: "var(--dashboard-muted)" }}>
                        {t("Distributed replicated block storage with Web UI dashboard.")}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Metrics Transport Mode (Thanos Sidecar gRPC vs Remote Write) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4" style={{ color: "var(--primary)" }} />
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {t("Observability Metrics Mode")}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMetricsMode("thanos_sidecar")}
                    className="flex items-start gap-3 p-3.5 rounded-xl text-left transition-all cursor-pointer"
                    style={{
                      background: "var(--form-input-bg)",
                      border:
                        metricsMode === "thanos_sidecar"
                          ? "1.5px solid var(--primary)"
                          : "1px solid var(--form-input-border)",
                      boxShadow: "none",
                    }}
                  >
                    <Server
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{
                        color: metricsMode === "thanos_sidecar" ? "var(--primary)" : "var(--dashboard-muted)",
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                          Thanos Sidecar gRPC
                        </span>
                        <span
                          className="text-[11px] px-2 py-0.5 rounded-full font-semibold"
                          style={{
                            background: "rgb(var(--primary-rgb) / 0.14)",
                            color: "var(--primary)",
                          }}
                        >
                          Port 30901
                        </span>
                      </div>
                      <p className="text-[11px] mt-1 mb-0 leading-snug" style={{ color: "var(--dashboard-muted)" }}>
                        {t("Uploads 2h TSDB blocks to MinIO + serves live gRPC queries.")}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMetricsMode("remote_write")}
                    className="flex items-start gap-3 p-3.5 rounded-xl text-left transition-all cursor-pointer"
                    style={{
                      background: "var(--form-input-bg)",
                      border:
                        metricsMode === "remote_write"
                          ? "1.5px solid var(--primary)"
                          : "1px solid var(--form-input-border)",
                      boxShadow: "none",
                    }}
                  >
                    <ShieldCheck
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{
                        color: metricsMode === "remote_write" ? "var(--primary)" : "var(--dashboard-muted)",
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                          Prometheus Remote Write
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                          {t("No Inbound Port")}
                        </span>
                      </div>
                      <p className="text-[11px] mt-1 mb-0 leading-snug" style={{ color: "var(--dashboard-muted)" }}>
                        {t("Pushes outbound over HTTPS every 15s. Best behind NAT/firewalls.")}
                      </p>
                    </div>
                  </button>
                </div>

                {metricsMode === "thanos_sidecar" && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <strong>{t("Action Required — Open Port 30901 (TCP):")}</strong>{" "}{t("Please allow inbound")}{" "}
                      <code className="px-1 py-0.5 rounded bg-amber-500/10 font-mono">30901/TCP</code>{" "}
                      (<code className="px-1 py-0.5 rounded bg-amber-500/10 font-mono">prometheus-thanos-grpc</code>{t(") on your cluster firewall/router so Central Thanos Querier can read live metrics. If you cannot open port")}{" "}
                      <code className="px-1 py-0.5 rounded bg-amber-500/10 font-mono">30901</code>{t(", select")}{" "}
                      <strong>Prometheus Remote Write</strong>{" "}{t("instead.")}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer (Image 1 elevated bordered Cancel + primary Arctic Harbor submit button) */}
        <div
          className="relative z-10 flex items-center justify-end gap-3 px-6 py-4 border-t shrink-0"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          {agentReg ? (
            <>
              <button
                type="button"
                onClick={handleClose}
                className="a8s-form-cancel-btn"
              >
                {currentStatus === "ACTIVE" ? t("Done") : t("Close")}
              </button>
              {currentStatus !== "ACTIVE" && (
                <button
                  type="button"
                  onClick={handleStartBootstrap}
                  disabled={!isConnected || currentStatus === "BOOTSTRAPPING" || isTriggeringBootstrap}
                  className="a8s-form-submit-btn"
                >
                  {currentStatus === "BOOTSTRAPPING" || isTriggeringBootstrap ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      {t("Bootstrapping...")}
                    </>
                  ) : isConnected ? (
                    <>
                      <Check size={15} />
                      {currentStatus === "DEGRADED" ? t("Try again") : t("Start Bootstrap")}
                    </>
                  ) : (
                    t("Waiting for Agent...")
                  )}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleClose}
                className="a8s-form-cancel-btn"
              >
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={mode === "AGENT" ? handleGenerateAgentCommand : handleSubmitKubeconfig}
                disabled={isSubmitting}
                className="a8s-form-submit-btn"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    {mode === "AGENT" ? t("Generating Command...") : t("Bootstrapping Cluster...")}
                  </>
                ) : mode === "AGENT" ? (
                  <>
                    <Check size={15} />
                    {t("Generate Install Command")}
                  </>
                ) : (
                  <>
                    <Check size={15} />
                    {t("Import & Bootstrap")}
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
