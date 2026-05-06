export type LogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  source: string;
  message: string;
};

export type ProjectPodTarget = {
  podName: string;
  sourceLabel: string;
};

export type KubernetesPodRecord = {
  name: string;
  phase: string;
  podIP: string | null;
  nodeName: string | null;
};

export type KubernetesPodSummaryRecord = {
  namespace: string;
  total: number;
  pods: KubernetesPodRecord[];
};

export type RuntimePodRecord = {
  name: string;
};

export type RuntimeServiceRecord = {
  serviceId: string;
  serviceName: string;
  pods: RuntimePodRecord[];
};

export type PodDiscoveryState = {
  key: string;
  targetsByServiceId: Record<string, ProjectPodTarget[]>;
  error: string | null;
};

export type KubernetesEntryState = {
  key: string;
  entriesByServiceId: Record<string, LogEntry[]>;
};