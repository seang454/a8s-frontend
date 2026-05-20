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

type MonitoringOverviewRecord = {
  namespace: string;
  generatedAt: string;
  clusters: MonitoringClusterMetric[];
  namespaceMetrics: MonitoringNamespaceMetrics;
  namespaceSeries: MonitoringMetricSeries[];
  projects: MonitoringProjectMetrics[];
};

export type {
  MonitoringClusterMetric,
  MonitoringMetricPoint,
  MonitoringMetricSeries,
  MonitoringNamespaceMetrics,
  MonitoringProjectMetrics,
  MonitoringOverviewRecord,
};
