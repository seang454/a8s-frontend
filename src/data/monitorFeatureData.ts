import type {
  MonitorFeatureMiniCardKey,
  MonitorFeaturePillarKey,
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

const monitorFeaturePrimaryChartSeries = [16, 18, 17, 19, 22, 26, 24, 28, 35, 32, 38, 42];

const monitorFeatureSecondaryChartSeries = [12, 13, 15, 14, 16, 18, 17, 20, 22, 21, 24, 26];

const monitorFeatureSparklineSeries = {
  latency: [10, 12, 11, 14, 15, 14, 16, 18],
  coverage: [7, 8, 8, 9, 11, 10, 12, 13],
} as const;

const monitorFeatureLogLines = [
  "[monitor] Streaming pod telemetry for my-app@prod",
  "[metrics] CPU usage stable at 42%, memory at 63%",
  "[metrics] p95 latency dropped from 221ms to 189ms",
  "[alerts] No critical alerts firing in the last 10m",
  "[alerts] Error budget burn rate within target window",
  "[logs] api-gateway: request 200 /v1/projects in 81ms",
  "[logs] billing-worker: invoice sync completed successfully",
  "[logs] edge-cache: refresh propagated to 3 regions",
  "[trace] checkout flow completed without retries",
  "[monitor] Dashboard status healthy across all services",
  "ops@a8s:~$",
] as const;

export {
  monitorFeatureLogLines,
  monitorFeatureMiniCardMeta,
  monitorFeaturePillarMeta,
  monitorFeaturePrimaryChartSeries,
  monitorFeatureSecondaryChartSeries,
  monitorFeatureSparklineSeries,
};
