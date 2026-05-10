import { LiveProjectListItemRecord } from "./live-project";

export type DeploymentKindFilter =
  | "all"
  | "database"
  | "dbcluster"
  | "monolith"
  | "microservices";
export type StatusFilter = "all" | "ready" | "building" | "failed";
export type OpenFilter = "kind" | "status" | null;

export type DeploymentListItem = {
  deleteAction:
    | {
        kind: "databaseDeployment";
        deploymentId: string;
        confirmName: string;
        label: string;
        description: string;
      }
    | {
        kind: "monolithRelease";
        projectId: string;
        releaseId: string;
        confirmName: string;
        label: string;
        description: string;
      }
    | {
        kind: "microserviceHistory";
        projectId: string;
        snapshotId: string;
        confirmName: string;
        label: string;
        description: string;
      }
    | null;
  removeAction:
    | {
        kind: "databaseProject";
        deploymentIds: string[];
        confirmName: string;
        label: string;
        description: string;
      }
    | {
        kind: "dbcluster";
        projectId: string;
        namespace: string | null;
        confirmName: string;
        label: string;
        description: string;
      }
    | {
        kind: "applicationProject";
        projectId: string;
        confirmName: string;
        label: string;
        description: string;
      }
    | null;
  href: string;
  iconLogoSrc: string | null;
  iconType: "database" | "cluster" | "microservices" | "monolith";
  id: string;
  kind: LiveProjectListItemRecord["kind"];
  kindLabel: string;
  meta: string;
  project: LiveProjectListItemRecord;
  projectUpdatedAt: string;
  runtimeLabel: string;
  statusGroup: Exclude<StatusFilter, "all">;
  statusPalette: {
    label: string;
    text: string;
    border: string;
    background: string;
  };
  subtitle: string;
  timestamp: string;
  title: string;
};

export type PendingDeploymentRemoval = {
  item: DeploymentListItem;
};

export type PendingProjectRemoval = {
  item: DeploymentListItem;
};