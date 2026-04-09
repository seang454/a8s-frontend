import type { RepositoryListItem } from "@/store/slices/repo-import-slice";

type RepositoryImportRouteStatus =
  | "ready"
  | "connect-required"
  | "auto-connect"
  | "error";

type RepositoryImportRouteResponse = {
  status: RepositoryImportRouteStatus;
  repositories: RepositoryListItem[];
  message?: string;
  redirectUrl?: string;
  totalCount?: number;
  hasMore?: boolean;
};

export type {
  RepositoryImportRouteResponse,
  RepositoryImportRouteStatus,
};
