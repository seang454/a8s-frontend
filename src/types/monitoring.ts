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
  projects: MonitoringProjectMetrics[];
};

export type {
  MonitoringClusterMetric,
  MonitoringNamespaceMetrics,
  MonitoringProjectMetrics,
  MonitoringOverviewRecord,
};
