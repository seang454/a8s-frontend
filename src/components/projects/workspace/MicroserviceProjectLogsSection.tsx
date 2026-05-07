"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Pause, Play, RotateCcw, Search } from "lucide-react";
import { fetchLiveMicroserviceProjectRuntimePods } from "@/lib/live-project-client";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import {
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { KubernetesEntryState, KubernetesPodRecord, KubernetesPodSummaryRecord, LogEntry, PodDiscoveryState, ProjectPodTarget, RuntimeServiceRecord } from "@/types/microserviceLog";

const APPLICATION_CLUSTER_TARGET = "primary";

function isKubernetesPodSummaryRecord(
  value: KubernetesPodSummaryRecord | { message?: string } | null,
): value is KubernetesPodSummaryRecord {
  return Boolean(
    value
      && typeof value === "object"
      && "namespace" in value
      && "total" in value
      && "pods" in value
      && Array.isArray(value.pods),
  );
}

function slugifyLogToken(value: string | null | undefined) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/g, "")
    .replace(/-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function truncateHostLabel(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return value.slice(0, maxLength).replace(/-+$/g, "");
}

function buildRuntimeServiceNameCandidates(projectName: string, serviceName: string) {
  const serviceSlug = slugifyLogToken(serviceName);
  const projectSlug = slugifyLogToken(projectName);
  const candidates = new Set<string>();

  if (projectSlug && serviceSlug) {
    candidates.add(truncateHostLabel(`${projectSlug}-${serviceSlug}`, 63));
  }
  if (serviceSlug) {
    candidates.add(truncateHostLabel(`workspace-stack-${serviceSlug}`, 63));
    candidates.add(serviceSlug);
  }

  return Array.from(candidates).filter(Boolean);
}

async function fetchNamespacePods(
  namespace: string,
  targetClusterName?: string,
): Promise<
  | { ok: true; data: KubernetesPodSummaryRecord }
  | { ok: false; message: string }
> {
  try {
    const response = await fetch(
      `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods${targetClusterName ? `?targetClusterName=${encodeURIComponent(targetClusterName)}` : ""}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
    const payload = (await response.json().catch(() => null)) as
      | KubernetesPodSummaryRecord
      | { message?: string }
      | null;

    if (!response.ok || !isKubernetesPodSummaryRecord(payload)) {
      return {
        ok: false,
        message:
          (payload && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : null) || "Could not load Kubernetes pods for this namespace.",
      };
    }

    return {
      ok: true,
      data: payload,
    };
  } catch {
    return {
      ok: false,
      message: "Could not reach the Kubernetes pod list route.",
    };
  }
}

function matchServicePodsByName(
  microserviceProject: LiveMicroserviceProjectRecord,
  serviceName: string,
  pods: KubernetesPodRecord[],
) {
  const candidates = buildRuntimeServiceNameCandidates(
    microserviceProject.name,
    serviceName,
  );

  return pods
    .filter((pod) =>
      candidates.some(
        (candidate) =>
          pod.name === candidate || pod.name.startsWith(`${candidate}-`),
      ),
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((pod) => ({
      podName: pod.name,
      sourceLabel: serviceName,
    }));
}

function levelTone(level: LogEntry["level"]) {
  switch (level) {
    case "warn":
      return "#f3b23c";
    case "error":
      return "#ff6b6b";
    case "success":
      return "#45d0bd";
    default:
      return "var(--dashboard-muted-strong)";
  }
}

function levelLabel(level: LogEntry["level"]) {
  switch (level) {
    case "warn":
      return "Warning";
    case "error":
      return "Error";
    case "success":
      return "Success";
    default:
      return "Info";
  }
}

function inferLogLevel(message: string): LogEntry["level"] {
  const normalizedMessage = message.trim().toLowerCase();

  if (
    normalizedMessage.includes(" error") ||
    normalizedMessage.startsWith("error") ||
    normalizedMessage.includes(" exception") ||
    normalizedMessage.includes(" failed") ||
    normalizedMessage.includes(" failure") ||
    normalizedMessage.includes("refused") ||
    normalizedMessage.includes("unhealthy")
  ) {
    return "error";
  }

  if (
    normalizedMessage.includes(" warn") ||
    normalizedMessage.startsWith("warn") ||
    normalizedMessage.includes(" waiting") ||
    normalizedMessage.includes("retry")
  ) {
    return "warn";
  }

  if (
    normalizedMessage.includes(" started") ||
    normalizedMessage.includes(" ready") ||
    normalizedMessage.includes("registered") ||
    normalizedMessage.includes("success") ||
    normalizedMessage.includes(" 200 ") ||
    normalizedMessage.includes(" up")
  ) {
    return "success";
  }

  return "info";
}

export function MicroserviceProjectLogsSection({
  microserviceProject,
}: {
  microserviceProject: LiveMicroserviceProjectRecord;
}) {
  const namespace = microserviceProject.workspaceNamespace?.trim() || "";
  const serviceLogKey = useMemo(
    () =>
      [
        microserviceProject.id,
        namespace,
        microserviceProject.updatedAt,
        microserviceProject.services.map((service) => service.id).join(","),
      ].join("|"),
    [microserviceProject.id, microserviceProject.services, microserviceProject.updatedAt, namespace],
  );

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [streaming, setStreaming] = useState(true);
  const [followLogs, setFollowLogs] = useState(true);
  const [filter, setFilter] = useState("");
  const [kubernetesStreamResetKey, setKubernetesStreamResetKey] = useState(0);
  const [podDiscoveryState, setPodDiscoveryState] = useState<PodDiscoveryState>({
    key: "",
    targetsByServiceId: {},
    error: null,
  });
  const [kubernetesEntryState, setKubernetesEntryState] =
    useState<KubernetesEntryState>({
      key: "",
      entriesByServiceId: {},
    });
  const logViewportRef = useRef<HTMLDivElement | null>(null);
  const kubernetesEventSourcesRef = useRef<EventSource[]>([]);
  const logSequenceRef = useRef(0);

  useEffect(() => {
    if (!namespace || microserviceProject.services.length === 0) {
      return;
    }

    let cancelled = false;

    async function loadPods() {
      const runtimePodsResult = await fetchLiveMicroserviceProjectRuntimePods(
        microserviceProject.id,
      );
      if (cancelled) {
        return;
      }

      if (!runtimePodsResult.ok) {
        setPodDiscoveryState({
          key: serviceLogKey,
          targetsByServiceId: {},
          error: runtimePodsResult.message,
        });
        return;
      }

      const targetsByServiceId: Record<string, ProjectPodTarget[]> = {};
      const runtimeServices = runtimePodsResult.data?.services || [];
      const runtimeServiceById = new Map<string, RuntimeServiceRecord>(
        runtimeServices.map((service: RuntimeServiceRecord) => [service.serviceId, service]),
      );
      const runtimeServiceByName = new Map<string, RuntimeServiceRecord>(
        runtimeServices.map((service: RuntimeServiceRecord) => [
          slugifyLogToken(service.serviceName),
          service,
        ]),
      );

      for (const service of microserviceProject.services) {
        const runtimeService =
          runtimeServiceById.get(service.id)
          || runtimeServiceByName.get(slugifyLogToken(service.name))
          || null;

        if (runtimeService) {
          targetsByServiceId[service.id] = runtimeService.pods.map((pod) => ({
            podName: pod.name,
            sourceLabel: pod.name,
          }));
        }
      }

      const missingServiceIds = microserviceProject.services
        .filter((service) => (targetsByServiceId[service.id] || []).length === 0)
        .map((service) => service.id);

      if (missingServiceIds.length > 0) {
        const namespacePodsResult = await fetchNamespacePods(
          namespace,
          APPLICATION_CLUSTER_TARGET,
        );
        if (!cancelled && namespacePodsResult.ok) {
          for (const service of microserviceProject.services) {
            if ((targetsByServiceId[service.id] || []).length > 0) {
              continue;
            }

            const matchedPods = matchServicePodsByName(
              microserviceProject,
              service.name,
              namespacePodsResult.data.pods,
            );
            if (matchedPods.length > 0) {
              targetsByServiceId[service.id] = matchedPods;
            }
          }
        }
      }

      setPodDiscoveryState({
        key: serviceLogKey,
        targetsByServiceId,
        error: null,
      });
    }

    void loadPods();
    const timer = window.setInterval(loadPods, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [microserviceProject, namespace, serviceLogKey]);

  const targetsByServiceId = useMemo(
    () =>
      podDiscoveryState.key === serviceLogKey
        ? podDiscoveryState.targetsByServiceId
        : {},
    [podDiscoveryState.key, podDiscoveryState.targetsByServiceId, serviceLogKey],
  );
  const firstServiceWithPods =
    microserviceProject.services.find(
      (service) => (targetsByServiceId[service.id] || []).length > 0,
    ) || null;
  const resolvedSelectedServiceId = microserviceProject.services.some(
    (service) => service.id === selectedServiceId,
  )
    ? selectedServiceId
    : firstServiceWithPods?.id || microserviceProject.services[0]?.id || "";
  const selectedService =
    microserviceProject.services.find(
      (service) => service.id === resolvedSelectedServiceId,
    ) || microserviceProject.services[0] || null;
  const podTargets = useMemo(
    () => (selectedService ? targetsByServiceId[selectedService.id] || [] : []),
    [selectedService, targetsByServiceId],
  );
  const kubernetesError =
    podDiscoveryState.key === serviceLogKey ? podDiscoveryState.error : null;
  const kubernetesLoading = podDiscoveryState.key !== serviceLogKey;

  useEffect(() => {
    kubernetesEventSourcesRef.current.forEach((eventSource) => eventSource.close());
    kubernetesEventSourcesRef.current = [];

    if (!streaming || !namespace || !selectedService || podTargets.length === 0) {
      return;
    }

    const nextSources = podTargets.map((target) => {
      const streamUrl = new URL(
        `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods/${encodeURIComponent(target.podName)}/logs`,
        window.location.origin,
      );
      streamUrl.searchParams.set("tailLines", "40");
      streamUrl.searchParams.set("targetClusterName", APPLICATION_CLUSTER_TARGET);

      const eventSource = new EventSource(streamUrl.toString());
      eventSource.addEventListener("log", (event) => {
        const message =
          typeof event.data === "string" ? event.data.trimEnd() : "";
        if (!message) {
          return;
        }

        setKubernetesEntryState((currentState) => {
          const currentEntries =
            currentState.key === serviceLogKey
              ? currentState.entriesByServiceId[selectedService.id] || []
              : [];
          logSequenceRef.current += 1;
          const nextEntry: LogEntry = {
            id: `pod-${selectedService.id}-${logSequenceRef.current}`,
            timestamp: new Date().toLocaleTimeString(),
            source: target.sourceLabel,
            level: inferLogLevel(message),
            message,
          };

          return {
            key: serviceLogKey,
            entriesByServiceId: {
              ...(currentState.key === serviceLogKey
                ? currentState.entriesByServiceId
                : {}),
              [selectedService.id]: [...currentEntries.slice(-199), nextEntry],
            },
          };
        });
      });
      return eventSource;
    });

    kubernetesEventSourcesRef.current = nextSources;

    return () => {
      nextSources.forEach((eventSource) => eventSource.close());
      kubernetesEventSourcesRef.current = [];
    };
  }, [
    kubernetesStreamResetKey,
    namespace,
    podTargets,
    selectedService,
    serviceLogKey,
    streaming,
  ]);

  const activeEntries = useMemo(
    () =>
      kubernetesEntryState.key === serviceLogKey && selectedService
        ? kubernetesEntryState.entriesByServiceId[selectedService.id] || []
        : [],
    [kubernetesEntryState.entriesByServiceId, kubernetesEntryState.key, selectedService, serviceLogKey],
  );

  const filteredEntries = useMemo(() => {
    const normalizedFilter = filter.trim().toLowerCase();
    if (!normalizedFilter) {
      return activeEntries;
    }

    return activeEntries.filter((entry) =>
      `${entry.source} ${entry.message} ${entry.level}`
        .toLowerCase()
        .includes(normalizedFilter),
    );
  }, [activeEntries, filter]);

  const hasFilter = filter.trim().length > 0;
  const lastEntryId = activeEntries[activeEntries.length - 1]?.id;

  useEffect(() => {
    const element = logViewportRef.current;
    if (!element || !followLogs) {
      return;
    }

    element.scrollTo({
      top: element.scrollHeight,
      behavior: activeEntries.length > 50 ? "instant" : "smooth",
    });
  }, [activeEntries.length, followLogs, lastEntryId]);

  if (!namespace || microserviceProject.services.length === 0) {
    return (
      <EmptySection
        title="No live logs available"
        body="This microservice project does not have a runtime namespace or services yet."
      />
    );
  }

  const showRuntimePlaceholder =
    kubernetesLoading || Boolean(kubernetesError) || podTargets.length === 0;
  const showEmptyBufferedState =
    !showRuntimePlaceholder && activeEntries.length === 0;
  const showEmptyFilteredState =
    !showRuntimePlaceholder && activeEntries.length > 0 && filteredEntries.length === 0;

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
        }}
      >
        <WorkspaceStat
          label="Service"
          value={selectedService?.name || "Pending"}
          description="Current runtime source"
        />
        <WorkspaceStat
          label="Pods"
          value={podTargets.length}
          description="Matched Kubernetes workloads"
        />
        <WorkspaceStat
          label="Buffered"
          value={activeEntries.length}
          description="Log lines in memory"
        />
      </div>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Service runtime logs"
          description="Live Kubernetes logs grouped by service. Pick a service to inspect its current runtime output."
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setFollowLogs((current) => !current)}
                style={actionButtonStyle(followLogs ? "accent" : "default")}
                className="text-white!"
              >
                {followLogs ? <Play size={14} /> : <Pause size={14} />}
                {followLogs ? "Following" : "Follow"}
              </button>
              <button
                type="button"
                onClick={() => setStreaming((current) => !current)}
                style={actionButtonStyle(streaming ? "accent" : "default")}
                className="text-white!"
              >
                {streaming ? <Pause size={14} /> : <Play size={14} />}
                {streaming ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedService) {
                    return;
                  }

                  setKubernetesEntryState((currentState) => ({
                    key: serviceLogKey,
                    entriesByServiceId: {
                      ...(currentState.key === serviceLogKey
                        ? currentState.entriesByServiceId
                        : {}),
                      [selectedService.id]: [],
                    },
                  }));
                  setKubernetesStreamResetKey((current) => current + 1);
                }}
                style={actionButtonStyle()}
              >
                <RotateCcw size={14} />
                Clear
              </button>
            </div>
          }
        />

        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: "minmax(220px, 280px) minmax(0, 1fr)" }}
        >
          <div className="grid gap-3" style={{ alignContent: "start" }}>
            {microserviceProject.services.map((service) => {
              const matchedPods = targetsByServiceId[service.id] || [];
              const isActive = service.id === selectedService?.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setSelectedServiceId(service.id)}
                  className="grid gap-2 text-left"
                  style={{
                    padding: "14px",
                    borderRadius: borderRadius.lg,
                    border: `1px solid ${
                      isActive
                        ? "color-mix(in srgb, var(--dashboard-accent) 45%, var(--dashboard-border) 55%)"
                        : "var(--dashboard-border)"
                    }`,
                    background: isActive
                      ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent) 12%, var(--dashboard-panel) 88%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 96%, transparent) 100%)"
                      : "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    cursor: "pointer",
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <strong style={{ ...typography.bodySm }}>{service.name}</strong>
                    <span
                      style={{
                        ...typography.caption,
                        color: matchedPods.length > 0 ? "#45d0bd" : "var(--dashboard-muted)",
                      }}
                    >
                      {matchedPods.length} pod{matchedPods.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {service.framework || service.serviceType || "service"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3" style={{ minWidth: 0 }}>
            <div
              className="grid gap-2.5"
              style={{
                padding: "10px 12px",
                borderRadius: borderRadius.md,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 100%)",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center gap-2"
                    style={{
                      minHeight: 30,
                      padding: "0 11px",
                      borderRadius: borderRadius.pill,
                      border: "1px solid var(--dashboard-border)",
                      background: streaming
                        ? "color-mix(in srgb, #45d0bd 10%, transparent)"
                        : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                      color: streaming ? "#45d0bd" : "var(--dashboard-muted)",
                      ...typography.caption,
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "999px",
                        background: streaming ? "#45d0bd" : "var(--dashboard-muted)",
                        boxShadow: streaming
                          ? "0 0 0 4px color-mix(in srgb, #45d0bd 16%, transparent)"
                          : "none",
                        flexShrink: 0,
                      }}
                    />
                    {streaming
                      ? podTargets.length > 0
                        ? `Streaming ${podTargets.length} pod${podTargets.length === 1 ? "" : "s"}`
                        : "Watching for pods"
                      : "Pod stream paused"}
                  </span>
                  <span
                    className="inline-flex items-center"
                    style={{
                      minHeight: 30,
                      padding: "0 11px",
                      borderRadius: borderRadius.pill,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted-strong)",
                      ...typography.caption,
                    }}
                  >
                    {selectedService?.name || "Service"}
                  </span>
                </div>
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {filter.trim()
                    ? `${filteredEntries.length} matching lines`
                    : `${activeEntries.length} buffered lines`}
                </span>
              </div>

              <div className="relative">
                <Search
                  size={16}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--dashboard-muted)",
                  }}
                />
                <input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder="Filter by pod, level, or message..."
                  style={{
                    width: "100%",
                    minHeight: 42,
                    padding: "0 14px 0 38px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    outline: "none",
                    fontSize: 14,
                    boxShadow: "inset 0 1px 0 color-mix(in srgb, #ffffff 18%, transparent)",
                  }}
                />
              </div>
            </div>

            <div
              ref={logViewportRef}
              className="grid gap-2"
              style={{
                height: 420,
                overflowY: "scroll",
                overscrollBehavior: "contain",
                scrollbarGutter: "stable",
                padding: "10px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "linear-gradient(180deg, #090909 0%, #060606 100%)",
                alignContent:
                  showRuntimePlaceholder ||
                  showEmptyBufferedState ||
                  showEmptyFilteredState
                    ? "stretch"
                    : "start",
              }}
            >
              {kubernetesLoading ? (
                <div
                  className="grid gap-2 place-items-center text-center"
                  style={{
                    minHeight: "100%",
                    height: "100%",
                    alignContent: "center",
                    padding: "18px",
                    borderRadius: borderRadius.lg,
                    border: "1px dashed var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    Resolving runtime pods
                  </strong>
                  <span>Looking for live Kubernetes workloads for this service.</span>
                </div>
              ) : null}
              {!kubernetesLoading && kubernetesError ? (
                <div
                  className="grid gap-2 place-items-center text-center"
                  style={{
                    minHeight: "100%",
                    height: "100%",
                    alignContent: "center",
                    padding: "18px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid color-mix(in srgb, #ff6b6b 20%, var(--dashboard-border) 80%)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, #ff6b6b 10%, var(--dashboard-panel) 90%) 0%, var(--dashboard-panel) 100%)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    Could not start runtime logs
                  </strong>
                  <span>{kubernetesError}</span>
                </div>
              ) : null}
              {!kubernetesLoading && !kubernetesError && podTargets.length === 0 ? (
                <div
                  className="grid gap-2 place-items-center text-center"
                  style={{
                    minHeight: "100%",
                    height: "100%",
                    alignContent: "center",
                    padding: "18px",
                    borderRadius: borderRadius.lg,
                    border: "1px dashed var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <strong style={{ color: "var(--dashboard-text)" }}>
                    Waiting for matching pods
                  </strong>
                  <span>
                    This service does not have any matched runtime pods yet.
                  </span>
                </div>
              ) : null}
              {filteredEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="grid gap-2 relative"
                  style={{
                    padding: "12px 14px",
                    borderRadius: borderRadius.md,
                    border: `1px solid ${
                      entry.level !== "info"
                        ? `color-mix(in srgb, ${levelTone(entry.level)} 16%, #ffffff08)`
                        : "#ffffff08"
                    }`,
                    background:
                      entry.level !== "info"
                        ? `color-mix(in srgb, ${levelTone(entry.level)} 6%, #ffffff05)`
                        : "#ffffff05",
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      insetBlock: 0,
                      insetInlineStart: 0,
                      width: 3,
                      background: levelTone(entry.level),
                      borderRadius: `${borderRadius.md} 0 0 ${borderRadius.md}`,
                    }}
                  />
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="inline-flex items-center"
                        style={{
                          minHeight: 22,
                          padding: "0 8px",
                          borderRadius: borderRadius.pill,
                          background: "#ffffff10",
                          color: "#a0a0a0",
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        {entry.source}
                      </span>
                      <span
                        className="inline-flex items-center"
                        style={{
                          minHeight: 22,
                          padding: "0 8px",
                          borderRadius: borderRadius.pill,
                          border: `1px solid color-mix(in srgb, ${levelTone(entry.level)} 30%, transparent)`,
                          color: levelTone(entry.level),
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                        }}
                      >
                        {levelLabel(entry.level)}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        color: "#808080",
                        fontFamily: "ui-monospace, monospace",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {entry.timestamp}
                    </span>
                  </div>
                  <span
                    style={{
                      color:
                        entry.level === "error"
                          ? "#ff8c8c"
                          : entry.level === "warn"
                            ? "#ffe0a3"
                            : entry.level === "success"
                              ? "#a3f0e5"
                              : "#e0e0e0",
                      fontFamily:
                        'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                      fontSize: 13,
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.6,
                      paddingInlineStart: 2,
                      overflowWrap: "anywhere",
                      wordBreak: "break-word",
                      minWidth: 0,
                    }}
                  >
                    {entry.message}
                  </span>
                </div>
              ))}
              {showEmptyBufferedState || showEmptyFilteredState ? (
                <div
                  className="grid gap-3 place-items-center text-center"
                  style={{
                    minHeight: "100%",
                    height: "100%",
                    alignContent: "center",
                    padding: "24px 18px",
                    borderRadius: borderRadius.lg,
                    border: "1px dashed var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 100%)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  <div
                    className="grid place-items-center"
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: "999px",
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    <FileText size={20} />
                  </div>
                  <div className="grid gap-1.5">
                    <strong style={{ color: "var(--dashboard-text)" }}>
                      {showEmptyBufferedState ? "No log lines yet" : "No matching log lines"}
                    </strong>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted)",
                        maxWidth: 420,
                      }}
                    >
                      {showEmptyBufferedState
                        ? "The stream is connected, but no runtime lines have been buffered for this service yet."
                        : "The current filter hides every buffered line. Clear the search or try a broader term."}
                    </span>
                  </div>
                  {hasFilter ? (
                    <button
                      type="button"
                      onClick={() => setFilter("")}
                      style={actionButtonStyle()}
                    >
                      <RotateCcw size={14} />
                      Clear search
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </WorkspaceSurface>
    </div>
  );
}
