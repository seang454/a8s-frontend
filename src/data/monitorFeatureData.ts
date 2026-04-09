import type {
  MonitorFeatureCapabilityKey,
  MonitorFeatureMiniCardKey,
  MonitorFeaturePillarKey,
  MonitorFeaturePreviewAlertItem,
  MonitorFeaturePreviewSignalCard,
  MonitorFeaturePreviewUptimeRow,
  MonitorFeatureTestingAuditKey,
} from "@/types/monitorFeature";

type MonitorFeatureMiniCardMeta = {
  key: MonitorFeatureMiniCardKey;
  accent: string;
  position: "leftTop" | "leftBottom" | "rightTop" | "rightBottom";
};

type MonitorFeaturePillarMeta = {
  key: MonitorFeaturePillarKey;
  accent: string;
};

type MonitorFeatureCapabilityMeta = {
  key: MonitorFeatureCapabilityKey;
  accent: string;
};

type MonitorFeatureTestingAuditMeta = {
  key: MonitorFeatureTestingAuditKey;
  accent: string;
};

const monitorFeatureMiniCardMeta: MonitorFeatureMiniCardMeta[] = [
  { key: "latency", accent: "#f59e0b", position: "leftTop" },
  { key: "coverage", accent: "#60a5fa", position: "leftBottom" },
  { key: "alerts", accent: "#fb7185", position: "rightTop" },
  { key: "services", accent: "#4ade80", position: "rightBottom" },
];

const monitorFeaturePillarMeta: MonitorFeaturePillarMeta[] = [
  { key: "metrics", accent: "#fb923c" },
  { key: "visualization", accent: "#f97316" },
  { key: "alerts", accent: "#ff6a22" },
  { key: "logs", accent: "#fdba74" },
];

const monitorFeatureCapabilityMeta: MonitorFeatureCapabilityMeta[] = [
  { key: "metrics", accent: "#fb923c" },
  { key: "scoped", accent: "#f59e0b" },
  { key: "alerts", accent: "#ff6a22" },
  { key: "deploymentLogs", accent: "#60a5fa" },
  { key: "scaling", accent: "#4ade80" },
  { key: "performance", accent: "#c084fc" },
];

const monitorFeatureTestingAuditMeta: MonitorFeatureTestingAuditMeta[] = [
  { key: "testing", accent: "#ff6a22" },
  { key: "audit", accent: "#60a5fa" },
];

const monitorFeaturePrimaryChartSeries = [16, 18, 17, 19, 22, 26, 24, 28, 35, 32, 38, 42];

const monitorFeatureSecondaryChartSeries = [12, 13, 15, 14, 16, 18, 17, 20, 22, 21, 24, 26];

const monitorFeatureSparklineSeries = {
  latency: [10, 12, 11, 14, 15, 14, 16, 18],
  coverage: [7, 8, 8, 9, 11, 10, 12, 13],
} as const;

const monitorFeatureLogLines = [
  `ts=14:20:11 level=info component=prometheus msg="server ready"`,
  `ts=14:20:12 level=info scrape_pool=api-gateway msg="cpu usage" value=42%`,
  `ts=14:20:13 level=info scrape_pool=api-gateway msg="memory usage" value=63%`,
  `ts=14:20:14 level=info scrape_pool=frontend msg="request rate" value=8.4k_rps`,
  `ts=14:20:15 level=info scrape_pool=frontend msg="error rate" value=0.12%`,
  `ts=14:20:16 level=warn component=alertmanager msg="high latency alert" service=payments`,
  `ts=14:20:17 level=warn component=alertmanager msg="disk alert firing" service=analytics`,
  `ts=14:20:18 level=info component=alertmanager msg="high latency resolved" service=payments`,
  `ts=14:20:19 level=info component=alertmanager msg="disk alert resolved" service=analytics`,
  `ts=14:20:20 level=info component=prometheus msg="target healthy" job=node-exporter`,
  `ts=14:20:21 level=info component=query msg="dashboard query ok" duration=84ms`,
  `ts=14:20:22 level=info component=query msg="range query ok" expr=rate(http_requests_total[5m])`,
  `ts=14:20:23 level=info component=prometheus msg="rules evaluated" group=app-alerts`,
  `ts=14:20:24 level=info scrape_pool=auth-service msg="cpu usage" value=36%`,
  `ts=14:20:25 level=info scrape_pool=payments msg="memory usage" value=58%`,
] as const;

const monitorPreviewSignalCards: readonly MonitorFeaturePreviewSignalCard[] = [
  {
    key: "cpu",
    title: "CPU Usage",
    subtitle: "api-gateway",
    badge: "68%",
    accent: "#f7b731",
    points: [24, 28, 29, 32, 34, 33, 36, 35, 38, 36, 37, 40],
    position: "leftTop",
  },
  {
    key: "memory",
    title: "Memory",
    subtitle: "api-gateway",
    badge: "54%",
    accent: "#60a5fa",
    points: [34, 30, 27, 28, 26, 29, 24, 27, 26, 28, 33, 30],
    position: "leftMiddle",
  },
  {
    key: "requests",
    title: "Request Rate",
    subtitle: "all services",
    badge: "8,420 rps",
    accent: "#7ee081",
    points: [40, 36, 39, 37, 42, 38, 40, 35, 36, 34, 28, 31],
    position: "leftBottom",
  },
];

const monitorPreviewAlertItems: readonly MonitorFeaturePreviewAlertItem[] = [
  {
    key: "breach",
    title: "Webhook Latency SLO Breach",
    status: "warning",
    statusLabel: "warning",
    time: "1h 12m ago",
    detail: "P99 2,400ms — exceeds 500ms threshold · payments · iad region",
    accent: "#f5b31d",
  },
  {
    key: "resolved",
    title: "Disk Alert Resolved",
    status: "resolved",
    statusLabel: "resolved",
    time: "5h ago",
    detail: "Disk usage returned to 42% after log rotation · payments · sin",
    accent: "#4ade80",
  },
];

const monitorPreviewUptimeRows: readonly MonitorFeaturePreviewUptimeRow[] = [
  ["api-gateway", "99.99%", "#4ade80"],
  ["frontend", "100%", "#4ade80"],
  ["auth-service", "99.98%", "#4ade80"],
  ["payments", "98.2%", "#f7b731"],
  ["analytics", "99.95%", "#4ade80"],
  ["admin", "0%", "#fb7185"],
  ["email", "99.99%", "#4ade80"],
];

export {
  monitorFeatureCapabilityMeta,
  monitorFeatureLogLines,
  monitorFeatureMiniCardMeta,
  monitorFeaturePillarMeta,
  monitorFeaturePrimaryChartSeries,
  monitorFeatureSecondaryChartSeries,
  monitorFeatureSparklineSeries,
  monitorFeatureTestingAuditMeta,
  monitorPreviewAlertItems,
  monitorPreviewSignalCards,
  monitorPreviewUptimeRows,
};
