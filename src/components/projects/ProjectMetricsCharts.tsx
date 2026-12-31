"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { ServerCrash } from "lucide-react";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { compactLabel, formatBytes, formatCpu, niceTicks } from "@/lib/metric-format";
import { fetchProjectHistory, type ProjectHistory, type ProjectHistoryRange } from "@/lib/monitoring-client";
import { cn } from "@/lib/utils";
import type { MonitoringMetricPoint, MonitoringProjectMetrics } from "@/types/monitoring";

const RANGES: { value: ProjectHistoryRange; label: string; ms: number }[] = [
  { value: "1h", label: "1h", ms: 3_600_000 },
  { value: "6h", label: "6h", ms: 21_600_000 },
  { value: "24h", label: "24h", ms: 86_400_000 },
];
const MAX_SERVICES = 10;
/** Every chart shows one measure, so they all share one color. */
const CONFIG = { value: { color: "var(--primary)" } } satisfies ChartConfig;

const formatRate = (value: number) => `${formatBytes(value)}/s`;

type ProjectMetricsChartsProps = {
  projectName: string;
  workloads: string[];
  releases: string[];
  namespace?: string | null;
  /** The services as they run now, or null while they are still loading. */
  services: MonitoringProjectMetrics[] | null;
};

export function ProjectMetricsCharts({
  projectName,
  workloads,
  releases,
  namespace,
  services,
}: ProjectMetricsChartsProps) {
  const { t } = useDashboardI18n();
  const [range, setRange] = useState<ProjectHistoryRange>("1h");
  const [loaded, setLoaded] = useState<{ range: ProjectHistoryRange; history: ProjectHistory } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchProjectHistory({ workloads, releases, namespace, range }).then((result) => {
      if (cancelled) return;
      if (result.data) setLoaded({ range, history: result.data });
      setError(result.data ? null : result.message);
    });
    return () => {
      cancelled = true;
    };
  }, [workloads, releases, namespace, range]);

  const isLoading = !error && loaded?.range !== range;
  const rangeMs = RANGES.find((item) => item.value === (loaded?.range ?? range))?.ms ?? 0;
  const history = loaded?.history ?? null;
  const hasSeveralServices = services ? services.length > 1 : workloads.length > 1;

  return (
    <section className="grid grid-cols-1 gap-4" aria-labelledby="project-history-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="project-history-title" className="m-0 text-[15px] font-semibold text-content">
          {t("Over time")}
        </h3>
        <SegmentedControl
          label={t("Time range")}
          value={range}
          options={RANGES}
          onChange={(next) => {
            setError(null);
            setRange(next);
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {error ? (
          <div className="a8s-glass-card rounded-2xl lg:col-span-2">
            <EmptyState
              compact
              tone="danger"
              icon={ServerCrash}
              title={t("The charts could not be loaded")}
              description={t(error)}
            />
          </div>
        ) : (
          <>
            <TimeChart
              title={t("CPU")}
              points={history?.cpuCores}
              stepSeconds={history?.stepSeconds}
              rangeMs={rangeMs}
              isLoading={isLoading}
              format={formatCpu}
              base={1000}
            />
            <TimeChart
              title={t("Memory")}
              points={history?.memoryBytes}
              stepSeconds={history?.stepSeconds}
              rangeMs={rangeMs}
              isLoading={isLoading}
              format={formatBytes}
              base={1024}
            />
            {hasSeveralServices ? null : (
              <TimeChart
                className="lg:col-span-2"
                title={t("Network traffic")}
                points={history?.networkBytesPerSecond}
                stepSeconds={history?.stepSeconds}
                rangeMs={rangeMs}
                isLoading={isLoading}
                format={formatRate}
                base={1024}
              />
            )}
          </>
        )}
        {hasSeveralServices ? (
          <ServiceMemoryChart className="lg:col-span-2" services={services} projectName={projectName} />
        ) : null}
      </div>
    </section>
  );
}

function ChartCard({
  title,
  detail,
  className,
  children,
}: {
  title: string;
  detail?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("a8s-glass-card min-w-0 rounded-2xl p-5", className)}>
      <div className="mb-4 flex min-h-5 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="m-0 text-[13.5px] font-medium text-content">{title}</h4>
        {detail ? <p className="m-0 text-[13px] tabular-nums text-muted">{detail}</p> : null}
      </div>
      {children}
    </div>
  );
}

type TimePoint = { time: number; value: number | null };

/** Adds an empty point where measurements are missing, so the line stops instead of bridging the gap. */
function withGaps(points: MonitoringMetricPoint[], stepSeconds: number): TimePoint[] {
  const result: TimePoint[] = [];
  for (const point of points) {
    const time = new Date(point.timestamp).getTime();
    const previous = result.at(-1);
    if (previous && time - previous.time > stepSeconds * 1500) {
      result.push({ time: previous.time + 1, value: null });
    }
    result.push({ time, value: point.value });
  }
  return result;
}

function TimeChart({
  title,
  points,
  stepSeconds = 60,
  rangeMs,
  isLoading,
  format,
  base,
  className,
}: {
  title: string;
  points: MonitoringMetricPoint[] | undefined;
  stepSeconds?: number;
  rangeMs: number;
  isLoading: boolean;
  format: (value: number) => string;
  base: 1000 | 1024;
  className?: string;
}) {
  const { t, locale } = useDashboardI18n();
  const data = useMemo(() => withGaps(points ?? [], stepSeconds), [points, stepSeconds]);
  const language = locale === "KH" ? "km-KH" : "en-GB";

  if (!points) {
    return (
      <ChartCard title={title} className={className}>
        <Skeleton className="h-[180px] w-full rounded-xl" />
      </ChartCard>
    );
  }
  if (data.length < 2) {
    return (
      <ChartCard title={title} className={className}>
        <p className="m-0 grid h-[180px] place-items-center text-center text-[13px] text-muted">
          {t("No history yet. It builds up while the project runs.")}
        </p>
      </ChartCard>
    );
  }

  const peak = Math.max(...points.map((point) => point.value));
  const levels = niceTicks(peak, base);
  const now = points[points.length - 1].value;
  const end = data[data.length - 1].time;
  const ticks = [0, 1, 2, 3, 4].map((part) => end - rangeMs + (rangeMs / 4) * part);
  const clock = (time: number) =>
    new Date(time).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  return (
    <ChartCard
      title={title}
      detail={t("Now {0} · Highest {1}", [format(now), format(peak)])}
      className={className}
    >
      <ChartContainer
        config={CONFIG}
        role="img"
        aria-label={`${title}: ${t("Now {0} · Highest {1}", [format(now), format(peak)])}`}
        className={cn(
          "aspect-auto h-[180px] w-full transition-opacity duration-200",
          isLoading && "opacity-40",
        )}
      >
        <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--app-border)" />
          <XAxis
            dataKey="time"
            type="number"
            domain={[end - rangeMs, end]}
            ticks={ticks}
            tickFormatter={clock}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            width={68}
            domain={[0, levels[levels.length - 1]]}
            ticks={levels}
            interval={0}
            tickFormatter={(value: number) => compactLabel(format(value))}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            cursor={{ stroke: "var(--app-border-strong)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TimePoint | undefined;
              return active && point && point.value !== null ? (
                <TooltipBox
                  label={new Date(point.time).toLocaleString(language, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    hourCycle: "h23",
                  })}
                  value={format(point.value)}
                />
              ) : null;
            }}
          />
          <Area
            dataKey="value"
            type="monotone"
            stroke="var(--color-value)"
            strokeWidth={2}
            fill="var(--color-value)"
            fillOpacity={0.1}
            dot={false}
            activeDot={{ r: 4, stroke: "var(--app-surface-solid)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  );
}

function ServiceMemoryChart({
  services,
  projectName,
  className,
}: {
  services: MonitoringProjectMetrics[] | null;
  projectName: string;
  className?: string;
}) {
  const { t } = useDashboardI18n();
  const title = t("Memory by service");

  if (!services) {
    return (
      <ChartCard title={title} className={className}>
        <Skeleton className="h-[200px] w-full rounded-xl" />
      </ChartCard>
    );
  }

  const prefix = `${projectName.toLowerCase()}-`;
  const data = services
    .map((service) => ({
      name: service.name.startsWith(prefix) ? service.name.slice(prefix.length) : service.name,
      value: service.memoryBytes,
    }))
    .sort((a, b) => b.value - a.value);
  const shown = data.slice(0, MAX_SERVICES);
  const labelWidth = Math.min(160, Math.max(...shown.map((service) => service.name.length)) * 7 + 12);

  return (
    <ChartCard
      className={className}
      title={title}
      detail={
        data.length > shown.length ? t("The {0} largest of {1}", [shown.length, data.length]) : t("Right now")
      }
    >
      <ChartContainer
        config={CONFIG}
        role="img"
        aria-label={`${title}: ${shown.map((service) => `${service.name} ${formatBytes(service.value)}`).join(", ")}`}
        className="aspect-auto w-full"
        style={{ height: shown.length * 34 }}
      >
        <BarChart
          data={shown}
          layout="vertical"
          margin={{ top: 0, right: 72, bottom: 0, left: 0 }}
          barSize={14}
        >
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="name"
            width={labelWidth}
            tickLine={false}
            axisLine={false}
            interval={0}
            tickFormatter={(name: string) => (name.length > 21 ? `${name.slice(0, 20)}…` : name)}
          />
          <ChartTooltip
            cursor={{ fill: "var(--app-surface-strong)", opacity: 0.5 }}
            content={({ active, payload }) => {
              const service = payload?.[0]?.payload as (typeof shown)[number] | undefined;
              return active && service ? (
                <TooltipBox label={service.name} value={formatBytes(service.value)} />
              ) : null;
            }}
          />
          <Bar dataKey="value" fill="var(--color-value)" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList
              dataKey="value"
              position="right"
              offset={8}
              formatter={(value) => compactLabel(formatBytes(Number(value)))}
              className="fill-content text-xs tabular-nums"
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}

function TooltipBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="a8s-glass-panel rounded-xl px-3 py-2 text-xs">
      <div className="text-muted">{label}</div>
      <div className="mt-0.5 font-semibold tabular-nums text-content">{value}</div>
    </div>
  );
}
