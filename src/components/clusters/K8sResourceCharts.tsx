"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type K8sResourceItem = Record<string, unknown> & {
  name?: string;
  namespace?: string;
  status?: string;
};

const PALETTE = [
  "#0ea5e9", // sky
  "#10b981", // emerald
  "#6366f1", // indigo
  "#f59e0b", // amber
  "#ec4899", // pink
  "#8b5cf6", // violet
  "#14b8a6", // teal
  "#e11d48", // red
];

function statusColor(label: string, fallbackIndex: number): string {
  const lower = label.toLowerCase();
  if (
    lower.includes("run")
    || lower.includes("ready")
    || lower.includes("active")
    || lower.includes("bound")
    || lower.includes("normal")
    || lower.includes("complete")
    || lower.includes("healthy")
    || lower.includes("succeeded")
  ) {
    return "#10b981";
  }
  if (
    lower.includes("pend")
    || lower.includes("warn")
    || lower.includes("suspend")
    || lower.includes("progress")
    || lower.includes("degraded")
  ) {
    return "#f59e0b";
  }
  if (
    lower.includes("fail")
    || lower.includes("error")
    || lower.includes("crash")
    || lower.includes("notready")
    || lower.includes("terminat")
  ) {
    return "#e11d48";
  }
  return PALETTE[fallbackIndex % PALETTE.length];
}

function shortLabel(raw: string, max = 16): string {
  if (raw.length <= max) return raw;
  return `${raw.slice(0, max - 1)}…`;
}

function parseRatio(raw: unknown): { ready: number; desired: number } {
  const text = String(raw || "0/0");
  const [left, right] = text.split("/");
  const ready = Number.parseInt(left || "0", 10) || 0;
  const desired = Number.parseInt(right || left || "0", 10) || 0;
  return { ready, desired };
}

function parseCapacityGiB(raw: unknown): number {
  const text = String(raw || "").trim();
  const match = text.match(/^([\d.]+)\s*(Ki|Mi|Gi|Ti|K|M|G|T)?/i);
  if (!match) return 0;
  const value = Number.parseFloat(match[1]);
  const unit = (match[2] || "").toLowerCase();
  if (unit === "ti" || unit === "t") return Number((value * 1024).toFixed(2));
  if (unit === "gi" || unit === "g") return Number(value.toFixed(2));
  if (unit === "mi" || unit === "m") return Number((value / 1024).toFixed(2));
  return Number(value.toFixed(2));
}

function countBy(
  items: K8sResourceItem[],
  extractor: (item: K8sResourceItem) => string,
  limit = 7,
) {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = extractor(item).trim() || "Unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value], idx) => ({
      name,
      shortName: shortLabel(name, 14),
      value,
      fill: statusColor(name, idx),
    }));
}

export function K8sResourceCharts({
  kind,
  label,
  items,
}: {
  kind: string;
  label: string;
  items: K8sResourceItem[];
}) {
  const { t } = useDashboardI18n();
  const effectiveKind = kind === "overview" ? "cronjobs" : kind;

  const {
    leftTitle,
    leftSubtitle,
    rightTitle,
    rightSubtitle,
    barData,
    barKeys,
    barConfig,
    pieData,
    pieConfig,
    summaryValue,
    summaryLabel,
  } = useMemo(() => {
    const build = (): {
      leftTitle: string;
      leftSubtitle: string;
      rightTitle: string;
      rightSubtitle: string;
      barData: Array<Record<string, string | number>>;
      barKeys: Array<{ key: string; color: string }>;
      barConfig: ChartConfig;
      pieData: Array<{ name: string; shortName: string; value: number; fill: string }>;
      pieConfig: ChartConfig;
      summaryValue: string;
      summaryLabel: string;
    } => {
    // 1. PODS: Top Memory (MiB) & CPU (m) + Status Pie
    if (effectiveKind === "pods") {
      const topPods = [...items]
        .sort(
          (a, b) =>
            Number(b.memoryUsageBytes || 0) - Number(a.memoryUsageBytes || 0),
        )
        .slice(0, 7)
        .map((p) => ({
          name: shortLabel(String(p.name || "pod"), 14),
          memoryMiB: Math.round(Number(p.memoryUsageBytes || 0) / (1024 * 1024)),
          cpuMilli: Math.round(Number(p.cpuUsageCores || 0) * 1000),
        }));

      const statusDist = countBy(items, (p) => String(p.status || "Running"));
      const runningCount = items.filter(
        (p) => String(p.status || "").toLowerCase() === "running",
      ).length;

      return {
        leftTitle: "Top Pods Resource Usage",
        leftSubtitle: "Live Memory (MiB) & CPU (m) across active pods",
        rightTitle: "Pod Status Distribution",
        rightSubtitle: "Real-time phase health breakdown",
        barData: topPods,
        barKeys: [
          { key: "memoryMiB", color: "#0ea5e9" },
          { key: "cpuMilli", color: "#10b981" },
        ],
        barConfig: {
          memoryMiB: { label: "Memory (MiB)", color: "#0ea5e9" },
          cpuMilli: { label: "CPU (m)", color: "#10b981" },
        } satisfies ChartConfig,
        pieData: statusDist,
        pieConfig: {
          value: { label: "Pods" },
        } satisfies ChartConfig,
        summaryValue: `${runningCount}/${items.length}`,
        summaryLabel: "Running",
      };
    }

    // 2. REPLICATED WORKLOADS: Ready vs Desired Replicas Bar + Status Pie
    if (
      effectiveKind === "deployments"
      || effectiveKind === "statefulsets"
      || effectiveKind === "daemonsets"
      || effectiveKind === "replicasets"
      || effectiveKind === "replicationcontrollers"
    ) {
      const workloadBars = items.slice(0, 8).map((w) => {
        const { ready, desired } = parseRatio(w.ready);
        return {
          name: shortLabel(String(w.name || "workload"), 14),
          ready,
          desired,
        };
      });
      const statusDist = countBy(items, (w) => String(w.status || "Active"));
      const totalReady = workloadBars.reduce((acc, row) => acc + row.ready, 0);
      const totalDesired = workloadBars.reduce((acc, row) => acc + row.desired, 0);

      return {
        leftTitle: `${label} Replicas (Ready vs Desired)`,
        leftSubtitle: "Live replica readiness per workload",
        rightTitle: `${label} Health Breakdown`,
        rightSubtitle: "Real-time workload status",
        barData: workloadBars,
        barKeys: [
          { key: "ready", color: "#10b981" },
          { key: "desired", color: "#6366f1" },
        ],
        barConfig: {
          ready: { label: "Ready", color: "#10b981" },
          desired: { label: "Desired", color: "#6366f1" },
        } satisfies ChartConfig,
        pieData: statusDist,
        pieConfig: { value: { label: label } } satisfies ChartConfig,
        summaryValue: `${totalReady}/${totalDesired}`,
        summaryLabel: "Replicas Ready",
      };
    }

    // 3. SERVICES: Namespace distribution Bar + Service Type Pie
    if (effectiveKind === "services") {
      const nsDist = countBy(items, (s) => String(s.namespace || "default"), 7);
      const typeDist = countBy(items, (s) => String(s.type || "ClusterIP"), 6).map(
        (entry, i) => ({ ...entry, fill: PALETTE[i % PALETTE.length] }),
      );

      return {
        leftTitle: "Services by Namespace",
        leftSubtitle: "Top namespaces by service count",
        rightTitle: "Service Type Breakdown",
        rightSubtitle: "ClusterIP, NodePort & LoadBalancer mix",
        barData: nsDist.map((d) => ({ name: d.shortName, count: d.value })),
        barKeys: [{ key: "count", color: "#0ea5e9" }],
        barConfig: { count: { label: "Services", color: "#0ea5e9" } } satisfies ChartConfig,
        pieData: typeDist,
        pieConfig: { value: { label: "Services" } } satisfies ChartConfig,
        summaryValue: String(items.length),
        summaryLabel: "Total Services",
      };
    }

    // 4. PVC / PV: Capacity (GiB) Bar + StorageClass / Status Pie
    if (
      effectiveKind === "persistentvolumeclaims"
      || effectiveKind === "persistentvolumes"
    ) {
      const capBars = items.slice(0, 8).map((v) => ({
        name: shortLabel(String(v.name || "vol"), 14),
        capacityGiB: parseCapacityGiB(v.capacity),
      }));
      const statusDist = countBy(items, (v) => String(v.status || "Bound"));
      const totalGiB = capBars.reduce((acc, r) => acc + r.capacityGiB, 0);

      return {
        leftTitle: "Storage Capacity (GiB)",
        leftSubtitle: "Allocated volume capacity per claim",
        rightTitle: "Volume Status Breakdown",
        rightSubtitle: "Bound vs Pending claims",
        barData: capBars,
        barKeys: [{ key: "capacityGiB", color: "#6366f1" }],
        barConfig: {
          capacityGiB: { label: "Capacity (GiB)", color: "#6366f1" },
        } satisfies ChartConfig,
        pieData: statusDist,
        pieConfig: { value: { label: "Volumes" } } satisfies ChartConfig,
        summaryValue: `${totalGiB.toFixed(1)} Gi`,
        summaryLabel: "Total Allocated",
      };
    }

    // 5. EVENTS: Top Reasons Bar + Normal vs Warning Pie
    if (effectiveKind === "events") {
      const reasonDist = countBy(items, (e) => String(e.reason || "Event"), 7);
      const typeDist = countBy(items, (e) => String(e.status || e.type || "Normal"), 4);

      return {
        leftTitle: "Top Event Reasons",
        leftSubtitle: "Most frequent Kubernetes cluster events",
        rightTitle: "Event Severity Breakdown",
        rightSubtitle: "Normal vs Warning events",
        barData: reasonDist.map((d) => ({ name: d.shortName, count: d.value })),
        barKeys: [{ key: "count", color: "#f59e0b" }],
        barConfig: { count: { label: "Events", color: "#f59e0b" } } satisfies ChartConfig,
        pieData: typeDist,
        pieConfig: { value: { label: "Events" } } satisfies ChartConfig,
        summaryValue: String(items.length),
        summaryLabel: "Recent Events",
      };
    }

    // 6. NODES: Status Pie + Role/Condition Bar
    if (effectiveKind === "nodes") {
      const statusDist = countBy(items, (n) => String(n.status || "Ready"));
      const nodeBars = items.slice(0, 8).map((n) => ({
        name: shortLabel(String(n.name || "node"), 14),
        cpuCores: Number(n.cpuCapacityCores || n.cpu || 2),
      }));

      return {
        leftTitle: "Cluster Nodes Overview",
        leftSubtitle: "Live node inventory & CPU capacity",
        rightTitle: "Node Readiness",
        rightSubtitle: "Ready vs NotReady nodes",
        barData: nodeBars,
        barKeys: [{ key: "cpuCores", color: "#0ea5e9" }],
        barConfig: { cpuCores: { label: "vCPU", color: "#0ea5e9" } } satisfies ChartConfig,
        pieData: statusDist,
        pieConfig: { value: { label: "Nodes" } } satisfies ChartConfig,
        summaryValue: String(items.length),
        summaryLabel: "Cluster Nodes",
      };
    }

    // 7. CONFIGMAPS / SECRETS: Keys count Bar + Type/Namespace Pie
    if (effectiveKind === "configmaps" || effectiveKind === "secrets") {
      const nsDist = countBy(items, (i) => String(i.namespace || "default"), 7);
      const typeDist = countBy(
        items,
        (i) => String(i.type || (effectiveKind === "configmaps" ? "ConfigMap" : "Opaque")),
        6,
      ).map((entry, idx) => ({ ...entry, fill: PALETTE[idx % PALETTE.length] }));

      return {
        leftTitle: `${label} by Namespace`,
        leftSubtitle: "Distribution across namespaces",
        rightTitle: `${label} Type Breakdown`,
        rightSubtitle: "Categorized by object type",
        barData: nsDist.map((d) => ({ name: d.shortName, count: d.value })),
        barKeys: [{ key: "count", color: "#6366f1" }],
        barConfig: { count: { label, color: "#6366f1" } } satisfies ChartConfig,
        pieData: typeDist,
        pieConfig: { value: { label } } satisfies ChartConfig,
        summaryValue: String(items.length),
        summaryLabel: `Total ${label}`,
      };
    }

    // 8. DEFAULT (Jobs, CronJobs, Ingresses, RBAC, Namespaces, CRDs, NetworkPolicies)
    const hasNamespaces = items.some((i) => Boolean(i.namespace));
    const groupDist = hasNamespaces
      ? countBy(items, (i) => String(i.namespace || "default"), 7)
      : countBy(
          items,
          (i) => String(i.group || i.scope || i.status || "Active"),
          7,
        );
    const statusDist = countBy(items, (i) => String(i.status || "Active"), 6);

    return {
      leftTitle: hasNamespaces ? `${label} by Namespace` : `${label} Breakdown`,
      leftSubtitle: hasNamespaces
        ? "Live count across cluster namespaces"
        : "Live distribution by category",
      rightTitle: `${label} Status`,
      rightSubtitle: "Real-time object state distribution",
      barData: groupDist.map((d) => ({ name: d.shortName, count: d.value })),
      barKeys: [{ key: "count", color: "#0ea5e9" }],
      barConfig: { count: { label, color: "#0ea5e9" } } satisfies ChartConfig,
      pieData: statusDist,
      pieConfig: { value: { label } } satisfies ChartConfig,
      summaryValue: String(items.length),
      summaryLabel: `Total ${label}`,
    };
    };
    return build();
  }, [effectiveKind, items, label]);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Shadcn Bar Chart */}
      <div className="a8s-glass-subcard flex flex-col gap-3 rounded-xl p-4 lg:col-span-7">
        <div className="flex items-start justify-between gap-2">
          <div className="grid gap-0.5">
            <h4 className="m-0 text-xs font-semibold text-content">{t(leftTitle)}</h4>
            <p className="m-0 text-[11px] text-muted">{t(leftSubtitle)}</p>
          </div>
          <span className="inline-flex h-5 items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            {t("Live")}
          </span>
        </div>

        <ChartContainer config={barConfig} className="h-[195px] w-full aspect-auto">
          <BarChart data={barData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              fontSize={10}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              fontSize={10}
              allowDecimals={false}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            {barKeys.map((series) => (
              <Bar
                key={series.key}
                dataKey={series.key}
                fill={series.color}
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </div>

      {/* Right: Shadcn Donut / Pie Chart */}
      <div className="a8s-glass-subcard flex flex-col gap-3 rounded-xl p-4 lg:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div className="grid gap-0.5">
            <h4 className="m-0 text-xs font-semibold text-content">{t(rightTitle)}</h4>
            <p className="m-0 text-[11px] text-muted">{t(rightSubtitle)}</p>
          </div>
          <span className="a8s-glass-elevated inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold text-content">
            {summaryValue} {t(summaryLabel)}
          </span>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <ChartContainer config={pieConfig} className="h-[185px] w-full aspect-auto">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                innerRadius={48}
                outerRadius={74}
                paddingAngle={3}
                strokeWidth={0}
              >
                {pieData.map((entry, idx) => (
                  <Cell key={`${entry.name}-${idx}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>

          <div className="grid max-w-[140px] gap-1.5 pr-1">
            {pieData.map((entry) => (
              <div
                key={entry.name}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="flex min-w-0 items-center gap-1.5 text-muted">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: entry.fill }}
                  />
                  <span className="truncate" title={entry.name}>
                    {entry.name}
                  </span>
                </span>
                <span className="font-mono font-semibold text-content">
                  {entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
