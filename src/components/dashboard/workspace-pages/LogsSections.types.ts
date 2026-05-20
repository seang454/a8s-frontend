import type { LiveProjectListItemRecord } from "@/types/live-project";

export type NamespacePodRecord = {
  name: string;
  phase: string;
  podIP: string | null;
  nodeName: string | null;
};

export type NamespacePodSummaryRecord = {
  namespace: string;
  total: number;
  pods: NamespacePodRecord[];
};

export type NamespaceLogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  pod: string;
  message: string;
};

export type ProjectLogOption = {
  project: LiveProjectListItemRecord;
  pods: NamespacePodRecord[];
};
