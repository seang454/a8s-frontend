import { DeploymentKindFilter, StatusFilter } from "@/types/live-deployment";

export const KIND_FILTER_OPTIONS: Array<{
  value: DeploymentKindFilter;
  label: string;
}> = [
  { value: "all", label: "All types" },
  { value: "monolith", label: "Monolith" },
  { value: "microservices", label: "Microservices" },
  { value: "database", label: "Database" },
  { value: "dbcluster", label: "DB Cluster" },
];

export const STATUS_FILTER_OPTIONS: Array<{
  value: StatusFilter;
  label: string;
}> = [
  { value: "all", label: "All statuses" },
  { value: "ready", label: "Ready" },
  { value: "building", label: "Active" },
  { value: "failed", label: "Failed" },
];