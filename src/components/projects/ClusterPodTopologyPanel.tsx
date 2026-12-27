"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, RefreshCcw } from "lucide-react";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type KubernetesPodSummary = {
  name: string;
  phase: string;
  podIP?: string | null;
  nodeName?: string | null;
  readyContainers?: number | null;
  totalContainers?: number | null;
  restartCount?: number | null;
  ageSeconds?: number | null;
  labels?: Record<string, string> | null;
};

type KubernetesPodSummaryResponse = {
  namespace: string;
  total: number;
  pods: KubernetesPodSummary[];
};

type ClusterPodTopologyPanelProps = {
  namespace: string;
  releaseName: string;
  targetClusterName?: string | null;
  title?: string;
  description?: string;
  maxWidth?: number | string;
};

function timestampLogLine(message: string) {
  return `[${new Date().toLocaleTimeString()}] ${message}`;
}

function appendBoundedLogLine(
  currentLines: string[],
  nextLine: string,
  limit = 300,
) {
  const trimmedLine = nextLine.trimEnd();
  if (!trimmedLine) {
    return currentLines;
  }

  return [...currentLines.slice(-(limit - 1)), trimmedLine];
}

function getPodReleaseLabel(pod: KubernetesPodSummary) {
  const labels = pod.labels ?? {};
  return (
    labels["app.kubernetes.io/instance"] ||
    labels["helm.sh/release"] ||
    labels.release ||
    labels.instance ||
    ""
  );
}

function filterReleasePods(
  pods: KubernetesPodSummary[],
  releaseName: string,
) {
  const normalizedReleaseName = releaseName.trim().toLowerCase();
  if (!normalizedReleaseName) {
    return [];
  }

  return pods.filter((pod) => {
    const podName = pod.name.toLowerCase();
    const releaseLabel = getPodReleaseLabel(pod).toLowerCase();
    return (
      releaseLabel === normalizedReleaseName ||
      podName.includes(normalizedReleaseName)
    );
  });
}

function isPodReady(pod: KubernetesPodSummary) {
  return (
    pod.phase?.toLowerCase() === "running" &&
    typeof pod.readyContainers === "number" &&
    typeof pod.totalContainers === "number" &&
    pod.totalContainers > 0 &&
    pod.readyContainers >= pod.totalContainers
  );
}

function getPodPhaseTone(phase: string | null | undefined) {
  const normalizedPhase = phase?.toLowerCase() || "unknown";

  if (normalizedPhase === "running") {
    return "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }

  if (normalizedPhase === "pending" || normalizedPhase === "containercreating") {
    return "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  }

  if (normalizedPhase === "failed" || normalizedPhase === "unknown") {
    return "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  }

  return "a8s-glass-tray text-[var(--app-text-muted)]";
}

function formatPodAge(ageSeconds: number | null | undefined) {
  if (typeof ageSeconds !== "number" || !Number.isFinite(ageSeconds)) {
    return "new";
  }

  if (ageSeconds < 60) {
    return `${Math.max(0, Math.floor(ageSeconds))}s`;
  }

  if (ageSeconds < 3600) {
    return `${Math.floor(ageSeconds / 60)}m`;
  }

  if (ageSeconds < 86400) {
    return `${Math.floor(ageSeconds / 3600)}h`;
  }

  return `${Math.floor(ageSeconds / 86400)}d`;
}

function formatPodReadiness(pod: KubernetesPodSummary) {
  if (
    typeof pod.readyContainers !== "number" ||
    typeof pod.totalContainers !== "number"
  ) {
    return "readiness pending";
  }

  return `${pod.readyContainers}/${pod.totalContainers} ready`;
}

function renderLogLine(line: string, index: number, isLatest: boolean) {
  const timestampMatch = line.match(/^(\[[^\]]+\])\s*(.*)$/);
  const timestamp = timestampMatch?.[1] ?? null;
  const message = timestampMatch?.[2] ?? line;

  return (
    <div
      key={`${index}-${line}`}
      className={isLatest ? "animate-pulse" : undefined}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        padding: "4px 2px",
        borderRadius: 12,
      }}
    >
      {timestamp ? (
        <span
          style={{
            flexShrink: 0,
            color: "#f8fafc",
            fontSize: 14,
            lineHeight: 1.5,
            letterSpacing: 0,
            opacity: 0.9,
          }}
        >
          {timestamp}
        </span>
      ) : null}
      <span style={{ minWidth: 0, color: isLatest ? "#f8fafc" : "#e2e8f0" }}>
        {message}
      </span>
    </div>
  );
}

export function ClusterPodTopologyPanel({
  namespace,
  releaseName,
  targetClusterName,
  title = "Live pod topology",
  description,
  maxWidth = 1040,
}: ClusterPodTopologyPanelProps) {
  const { t } = useDashboardI18n();
  const normalizedNamespace = namespace.trim();
  const normalizedReleaseName = releaseName.trim();
  const normalizedTargetClusterName = targetClusterName?.trim() || "";
  const panelEnabled = Boolean(normalizedNamespace && normalizedReleaseName);
  const contextKey = panelEnabled
    ? `${normalizedNamespace}:${normalizedReleaseName}:${normalizedTargetClusterName}`
    : "";
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [pods, setPods] = useState<KubernetesPodSummary[]>([]);
  const [podsLoading, setPodsLoading] = useState(false);
  const [podsError, setPodsError] = useState<string | null>(null);
  const [selectedPodName, setSelectedPodName] = useState("");
  const [selectedPodLogLines, setSelectedPodLogLines] = useState<string[]>([]);
  const [selectedPodLogError, setSelectedPodLogError] = useState<string | null>(
    null,
  );
  const selectedPod = useMemo(
    () => pods.find((pod) => pod.name === selectedPodName) ?? null,
    [pods, selectedPodName],
  );
  const panelDescription =
    description ||
    `Release ${normalizedReleaseName} in namespace ${normalizedNamespace}. Click a pod to inspect its own log stream.`;

  useEffect(() => {
    const resetTimeoutId = window.setTimeout(() => {
      setPods([]);
      setPodsError(null);
      setSelectedPodName("");
      setSelectedPodLogLines([]);
      setSelectedPodLogError(null);
    }, 0);

    return () => window.clearTimeout(resetTimeoutId);
  }, [contextKey]);

  useEffect(() => {
    if (!panelEnabled) {
      const loadingTimeoutId = window.setTimeout(() => {
        setPodsLoading(false);
      }, 0);

      return () => window.clearTimeout(loadingTimeoutId);
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const clearScheduledPoll = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const loadPods = async () => {
      if (cancelled) {
        return;
      }

      setPodsLoading(true);

      try {
        const podsUrl = new URL(
          `/api/kubernetes/namespaces/${encodeURIComponent(normalizedNamespace)}/pods`,
          window.location.origin,
        );

        if (normalizedTargetClusterName) {
          podsUrl.searchParams.set(
            "targetClusterName",
            normalizedTargetClusterName,
          );
        }

        const response = await fetch(podsUrl.toString(), {
          method: "GET",
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | (KubernetesPodSummaryResponse & { message?: string })
          | { message?: string }
          | null;
        const payloadPods =
          payload && "pods" in payload && Array.isArray(payload.pods)
            ? payload.pods
            : null;

        if (!response.ok || !payloadPods) {
          const message =
            payload &&
            "message" in payload &&
            typeof payload.message === "string"
              ? payload.message
              : "Could not load pods for this database release yet.";
          throw new Error(message);
        }

        const nextPods = filterReleasePods(payloadPods, normalizedReleaseName);

        if (cancelled) {
          return;
        }

        setPods(nextPods);
        setPodsError(null);
        setSelectedPodName((currentPodName) => {
          if (nextPods.some((pod) => pod.name === currentPodName)) {
            return currentPodName;
          }

          const preferredPod = nextPods.find(isPodReady) ?? nextPods[0];
          return preferredPod?.name ?? "";
        });
      } catch (error) {
        if (!cancelled) {
          setPodsError(
            error instanceof Error
              ? error.message
              : "Could not load pods for this database release yet.",
          );
        }
      } finally {
        if (!cancelled) {
          setPodsLoading(false);
          timeoutId = setTimeout(loadPods, 4000);
        }
      }
    };

    void loadPods();

    return () => {
      cancelled = true;
      clearScheduledPoll();
    };
  }, [
    normalizedNamespace,
    normalizedReleaseName,
    normalizedTargetClusterName,
    panelEnabled,
    refreshNonce,
  ]);

  useEffect(() => {
    if (!panelEnabled || !normalizedNamespace || !selectedPodName) {
      return;
    }

    const resetLogTimeoutId = window.setTimeout(() => {
      setSelectedPodLogError(null);
      setSelectedPodLogLines([
        timestampLogLine(`Opening log stream for pod ${selectedPodName}.`),
      ]);
    }, 0);

    const streamUrl = new URL(
      `/api/kubernetes/namespaces/${encodeURIComponent(normalizedNamespace)}/pods/${encodeURIComponent(selectedPodName)}/logs`,
      window.location.origin,
    );
    streamUrl.searchParams.set("tailLines", "120");

    if (normalizedTargetClusterName) {
      streamUrl.searchParams.set("targetClusterName", normalizedTargetClusterName);
    }

    const eventSource = new EventSource(streamUrl.toString());

    eventSource.onopen = () => {
      setSelectedPodLogError(null);
      setSelectedPodLogLines((currentLines) =>
        appendBoundedLogLine(
          currentLines,
          timestampLogLine(`Connected to pod ${selectedPodName} logs.`),
        ),
      );
    };

    eventSource.addEventListener("log", (event) => {
      const message =
        typeof (event as MessageEvent<string>).data === "string"
          ? (event as MessageEvent<string>).data.trimEnd()
          : "";

      if (!message) {
        return;
      }

      setSelectedPodLogLines((currentLines) =>
        appendBoundedLogLine(currentLines, timestampLogLine(message)),
      );
    });

    eventSource.onerror = () => {
      setSelectedPodLogError(
        "Pod log stream paused. It will reconnect automatically while the pod exists.",
      );
    };

    return () => {
      window.clearTimeout(resetLogTimeoutId);
      eventSource.close();
    };
  }, [
    normalizedNamespace,
    normalizedTargetClusterName,
    panelEnabled,
    selectedPodName,
  ]);

  if (!panelEnabled) {
    return (
      <div
        className="a8s-glass-card rounded-2xl"
        style={{
          padding: 20,
          color: "var(--app-text-muted)",
          ...typography.bodySm,
        }}
      >
        {t("Namespace and release name are required before pod logs can be opened.")}
      </div>
    );
  }

  return (
    <div
      className="a8s-glass-card rounded-2xl w-full"
      style={{
        maxWidth,
        padding: "20px",
      }}
    >
      <div
        className="flex flex-wrap items-start justify-between gap-3"
        style={{
          paddingBottom: 14,
          borderBottom: "1px solid var(--app-border)",
          marginBottom: 14,
        }}
      >
        <div className="grid gap-1">
          <strong
            style={{
              ...typography.bodyStrong,
              color: "var(--dashboard-text)",
            }}
          >
            {t(title)}
          </strong>
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
            }}
          >
            {t(panelDescription)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRefreshNonce((current) => current + 1)}
            className="a8s-btn-glass inline-flex items-center gap-2"
            style={{
              minHeight: 34,
              padding: "0 12px",
              borderRadius: 9999,
              ...typography.caption,
              fontWeight: 600,
            }}
          >
            <RefreshCcw size={13} />
            {t("Refresh")}
          </button>
          <span
            className="a8s-glass-tray inline-flex items-center gap-2 rounded-xl"
            style={{
              minHeight: 34,
              padding: "0 12px",
              color: "var(--app-text)",
              ...typography.caption,
              fontWeight: 600,
            }}
          >
            {podsLoading ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : null}
            {pods.length} {pods.length === 1 ? "pod" : "pods"}
          </span>
        </div>
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          alignItems: "stretch",
        }}
      >
        <div
          className="grid gap-2"
          style={{
            alignContent: "start",
            maxHeight: 520,
            overflowY: "auto",
            paddingRight: 2,
          }}
        >
          {podsError ? (
            <div
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              style={{
                padding: "12px 14px",
                ...typography.bodySm,
              }}
            >
              {t(podsError)}
            </div>
          ) : null}

          {pods.length > 0 ? (
            pods.map((pod) => {
              const isSelected = pod.name === selectedPodName;
              const phaseToneClass = getPodPhaseTone(pod.phase);
              const restartCount =
                typeof pod.restartCount === "number" ? pod.restartCount : 0;

              return (
                <button
                  key={pod.name}
                  type="button"
                  onClick={() => setSelectedPodName(pod.name)}
                  className={`${
                    isSelected ? "a8s-glass-elevated" : "a8s-glass-subcard"
                  } grid w-full gap-2 rounded-xl text-left transition-all`}
                  style={{
                    padding: "12px 14px",
                    borderColor: isSelected ? "var(--primary)" : undefined,
                    color: "var(--app-text)",
                    cursor: "pointer",
                  }}
                >
                  <span className="flex min-w-0 items-start justify-between gap-3">
                    <span
                      style={{
                        minWidth: 0,
                        ...typography.bodyStrong,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {pod.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full border ${phaseToneClass}`}
                      style={{
                        padding: "3px 9px",
                        ...typography.caption,
                        fontWeight: 600,
                      }}
                    >
                      {pod.phase || t("Unknown")}
                    </span>
                  </span>

                  <span
                    className="flex flex-wrap gap-x-3 gap-y-1"
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    <span>{formatPodReadiness(pod)}</span>
                    <span>{restartCount} restarts</span>
                    <span>{formatPodAge(pod.ageSeconds)}{" "}{t("old")}</span>
                  </span>

                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {pod.nodeName || pod.podIP || t("Waiting for scheduler")}
                  </span>
                </button>
              );
            })
          ) : (
            <div
              className="a8s-glass-tray rounded-xl"
              style={{
                padding: "18px",
                borderStyle: "dashed",
                color: "var(--app-text-muted)",
                ...typography.bodySm,
              }}
            >
              {t("Waiting for Kubernetes to create pods for this release.")}
            </div>
          )}
        </div>

        <div className="grid gap-3" style={{ minWidth: 0 }}>
          <div className="grid gap-1">
            <strong
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                overflowWrap: "anywhere",
              }}
            >
              {selectedPod?.name || t("Select a pod")}
            </strong>
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
              }}
            >
              {selectedPod
                ? `${formatPodReadiness(selectedPod)} - ${selectedPod.phase || "Unknown"}`
                : t("The first ready pod will be selected automatically.")}
            </span>
          </div>

          {selectedPodLogError ? (
            <div
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              style={{
                padding: "10px 12px",
                ...typography.bodySm,
              }}
            >
              {t(selectedPodLogError)}
            </div>
          ) : null}

          <div
            className="rounded-xl border"
            style={{
              minHeight: 360,
              maxHeight: 520,
              overflowY: "auto",
              padding: "12px 14px",
              borderColor: "var(--app-border-strong)",
              background: "#0f172a",
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace",
              fontSize: 14,
              lineHeight: 1.6,
              color: "#e2e8f0",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {selectedPodLogLines.length > 0
              ? selectedPodLogLines.map((line, index) =>
                  renderLogLine(
                    line,
                    index,
                    index === selectedPodLogLines.length - 1,
                  ),
                )
              : selectedPod
                ? t("Waiting for the first pod log line...")
                : t("Pod logs will appear here after Kubernetes creates the pods.")}
          </div>
        </div>
      </div>
    </div>
  );
}