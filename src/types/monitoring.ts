type MonitoringClusterMetric = {
  cluster: string;
  upTargets: number;
  nodes: number;
};

type MonitoringNamespaceMetrics = {
  totalPods: number;
  runningPods: number;
  pendingPods: number;
  failedPods: number;
  cpuCores: number;
  memoryBytes: number;
  restartsLastHour: number;
  networkReceiveBytesPerSecond: number;
  networkTransmitBytesPerSecond: number;
  cpuRequestsUsed?: number;
  cpuRequestsLimit?: number;
  memoryRequestsUsed?: number;
  memoryRequestsLimit?: number;
  storageRequestsUsed?: number;
  storageRequestsLimit?: number;
  cpuLimitsUsed?: number;
  cpuLimitsLimit?: number;
  memoryLimitsUsed?: number;
  memoryLimitsLimit?: number;
};

type MonitoringMetricPoint = {
  timestamp: string;
  value: number;
};

type MonitoringMetricSeries = {
  key: string;
  label: string;
  unit: string;
  points: MonitoringMetricPoint[];
};

type MonitoringProjectMetrics = {
  id: string;
  name: string;
  kind: string;
  status: string;
  namespace: string;
  totalPods: number;
  runningPods: number;
  pendingPods: number;
  failedPods: number;
  cpuCores: number;
  memoryBytes: number;
  restartsLastHour: number;
};

type MonitoringTelemetrySummary = {
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  errorRatePercent: number;
  uptimePercent: number;
  errorRateSeries: MonitoringMetricPoint[];
};

type MonitoringOverviewRecord = {
  namespace: string;
  generatedAt: string;
  clusters: MonitoringClusterMetric[];
  namespaceMetrics: MonitoringNamespaceMetrics;
  namespaceSeries: MonitoringMetricSeries[];
  projects: MonitoringProjectMetrics[];
  telemetry?: MonitoringTelemetrySummary;
};

export type {
  MonitoringClusterMetric,
  MonitoringMetricPoint,
  MonitoringMetricSeries,
  MonitoringNamespaceMetrics,
  MonitoringProjectMetrics,
  MonitoringTelemetrySummary,
  MonitoringOverviewRecord,
};
