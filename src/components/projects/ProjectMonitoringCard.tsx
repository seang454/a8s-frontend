"use client";

import { useEffect, useMemo, useState } from "react";
import { ServerCrash } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchMonitoringOverview } from "@/lib/monitoring-client";
import type { MonitoringProjectMetrics } from "@/types/monitoring";
import { useMonitoringWebSocket } from "@/hooks/useMonitoringWebSocket";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type ProjectMonitoringCardProps = {
  projectIds?: Array<string | null | undefined>;
  projectName?: string | null;
  /** Exact names of the workloads, for a project with several services. */
  workloadNames?: string[];
  /** Releases whose workloads get their own suffix, such as a database. */
  releaseNames?: string[];
  namespace?: string | null;
};

function safeNumber(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function compactNumber(value: number | null | undefined, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits,
  }).format(safeNumber(value));
}

function formatCpu(value: number | null | undefined) {
  const cpu = safeNumber(value);
  if (cpu < 1) {
    return `${Math.round(cpu * 1000)}m`;
  }
  return `${cpu.toFixed(cpu >= 10 ? 0 : 2)} cores`;
}

function formatBytes(value: number | null | undefined) {
  const bytes = safeNumber(value);
  if (bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function normalizeText(value: string | null | undefined) {
  return (value || "").trim().toLowerCase();
}

function toKey(values: Array<string | null | undefined>) {
  return values.map(normalizeText).filter(Boolean).join("|");
}

/** A project can run as several workloads, one for each service, so its numbers are their sum. */
function sumProjectMetrics(
  workloads: MonitoringProjectMetrics[],
  names: string[],
  releases: string[],
): MonitoringProjectMetrics | null {
  const parts = workloads.filter((workload) => {
    const name = normalizeText(workload.name);
    return (
      names.includes(name) ||
      names.includes(normalizeText(workload.id)) ||
      releases.some((release) => name === release || name.startsWith(`${release}-`))
    );
  });
  if (parts.length === 0) return null;

  const sum = (key: "totalPods" | "runningPods" | "pendingPods" | "failedPods" | "cpuCores" | "memoryBytes" | "restartsLastHour") =>
    parts.reduce((total, part) => total + safeNumber(part[key]), 0);
  return {
    ...parts[0],
    totalPods: sum("totalPods"),
    runningPods: sum("runningPods"),
    pendingPods: sum("pendingPods"),
    failedPods: sum("failedPods"),
    cpuCores: sum("cpuCores"),
    memoryBytes: sum("memoryBytes"),
    restartsLastHour: sum("restartsLastHour"),
  };
}

function healthMeta(project: MonitoringProjectMetrics) {
  const failed = safeNumber(project.failedPods);
  const pending = safeNumber(project.pendingPods);
  const total = safeNumber(project.totalPods);
  const running = safeNumber(project.runningPods);
  if (failed > 0 || pending > 0) {
    return { label: "Attention", className: "text-rose-700 dark:text-rose-300" };
  }
  if (total > 0 && running >= total) {
    return { label: "Healthy", className: "text-emerald-700 dark:text-emerald-300" };
  }
  if (total > 0) {
    return { label: "Starting", className: "text-amber-700 dark:text-amber-300" };
  }
  return { label: "No pods", className: "text-muted" };
}

export function ProjectMonitoringCard({
  projectIds = [],
  projectName,
  workloadNames = [],
  releaseNames = [],
  namespace,
}: ProjectMonitoringCardProps) {
  const { t } = useDashboardI18n();
  const [project, setProject] = useState<MonitoringProjectMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const namesKey = toKey([...projectIds, projectName, ...workloadNames]);
  const releasesKey = toKey(releaseNames);
  const names = useMemo(() => namesKey.split("|").filter(Boolean), [namesKey]);
  const releases = useMemo(() => releasesKey.split("|").filter(Boolean), [releasesKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadMonitoring() {
      setLoading(true);
      setError(null);
      const result = await fetchMonitoringOverview({
        includeSeries: false,
        includeProjects: true,
        includeNamespaceDetails: false,
        namespace,
      });

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setProject(null);
        setError(result.message || "Could not load project monitoring.");
        setLoading(false);
        return;
      }

      setProject(sumProjectMetrics(result.data.projects, names, releases));
      setLoading(false);
    }

    void loadMonitoring();

    return () => {
      cancelled = true;
    };
  }, [names, releases, namespace]);

  useMonitoringWebSocket((newData) => {
    const updatedProject = sumProjectMetrics(newData.projects, names, releases);
    if (updatedProject) {
      setProject(updatedProject);
      setError(null);
      setLoading(false);
    }
  });

  const meta = project ? healthMeta(project) : null;

  const restarts = safeNumber(project?.restartsLastHour);

  return (
    <section className="a8s-glass-card overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
        <h3 className="m-0 text-[15px] font-semibold text-content">{t("Project Monitoring")}</h3>
        {meta ? (
          <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium", meta.className)}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {t(meta.label)}
          </span>
        ) : null}
      </div>

      {loading ? (
        <div role="status" aria-label={t("Loading project monitoring...")} className="grid grid-cols-2 gap-6 p-5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="grid grid-cols-1 gap-2.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState compact tone="danger" icon={ServerCrash} title={t("Metrics are unavailable")} description={t(error)} />
      ) : !project || !meta ? (
        <EmptyState
          compact
          title={t("No metrics yet")}
          description={t("Metrics appear here once the project is deployed and running.")}
        />
      ) : (
        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-5 p-5 sm:grid-cols-4">
          {[
            {
              label: t("Running Pods"),
              value: compactNumber(project.runningPods),
              hint: t("of {0}", [compactNumber(project.totalPods)]),
            },
            { label: "CPU", value: formatCpu(project.cpuCores) },
            { label: t("Memory"), value: formatBytes(project.memoryBytes) },
            {
              label: t("Restarts (1h)"),
              value: compactNumber(restarts, 1),
              className: restarts > 0 ? "text-amber-700 dark:text-amber-300" : undefined,
            },
          ].map((stat) => (
            <div key={stat.label} className="min-w-0">
              <dt className="text-xs text-muted">{stat.label}</dt>
              <dd
                className={cn(
                  "m-0 mt-1 text-xl font-semibold leading-tight tabular-nums text-content",
                  stat.className,
                )}
              >
                {stat.value}
                {stat.hint ? (
                  <span className="ml-1.5 text-xs font-normal text-muted">{stat.hint}</span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
