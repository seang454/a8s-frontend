import type { RepositoryListItem } from "@/store/slices/repo-import-slice";

import type { RepoProvider } from "@/data/deployments/deployment-types";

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
  accessLevel?: "public" | "private";
  privateAccessAvailable?: boolean;
};

type RepositoryProviderPreferenceResponse = {
  preferredProvider: RepoProvider | null;
  brokeredProvider: RepoProvider | null;
  linkedProviders: RepoProvider[];
};

export type {
  RepositoryImportRouteResponse,
  RepositoryImportRouteStatus,
  RepositoryProviderPreferenceResponse,
};
