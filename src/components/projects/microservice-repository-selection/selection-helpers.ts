import { buildRepositoryUrl, getRepositoryProviderLabel } from "@/data/deployments/deployment-data";
import type {
  RepositoryImportRouteStatus,
} from "@/types/gitIntegration";
import type {
  CanvasImportMode,
  CanvasSelectedRepository,
} from "@/types/project-canvas";
import type {
  ProviderKey,
  RepositoryListItem,
} from "@/store/slices/repo-import-slice";

export const providers: ProviderKey[] = ["github", "gitlab"];
export const initialRepositoryLimit = 500;
export const repositoryLimitStep = 500;

export type ActiveProviderState = {
  hasMore: boolean;
  message: string | null;
  redirectUrl: string | null;
  repositories: RepositoryListItem[];
  status: RepositoryImportRouteStatus | "loading" | "connecting";
  totalCount: number;
  accessLevel: "public" | "private";
  privateAccessAvailable: boolean;
};

export const emptyProviderState: ActiveProviderState = {
  hasMore: false,
  message: null,
  redirectUrl: null,
  repositories: [],
  status: "loading",
  totalCount: 0,
  accessLevel: "public",
  privateAccessAvailable: false,
};

export function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  return fallback;
}

export function toCanvasSelectedRepository(
  repository: RepositoryListItem,
): CanvasSelectedRepository {
  return {
    provider: repository.provider,
    id: repository.id,
    name: repository.name,
    fullName: repository.fullName || repository.name,
    htmlUrl:
      repository.htmlUrl
      || buildRepositoryUrl(
        repository.provider,
        repository.fullName || repository.name,
      ),
    defaultBranch: repository.defaultBranch || "main",
    privateRepo: repository.privateRepo,
  };
}

export function repositoryKey(
  repository: Pick<CanvasSelectedRepository, "provider" | "id" | "fullName">,
) {
  return `${repository.provider}:${repository.id ?? repository.fullName}`;
}

export function deriveInitialImportMode(
  repositories: CanvasSelectedRepository[],
  storedMode: CanvasImportMode,
) {
  if (repositories.length > 1) {
    return "multi-repo";
  }

  if (repositories.length === 1 && storedMode === "multi-repo") {
    return "multi-repo";
  }

  return storedMode;
}

export function buildSelectionLabel(repository: RepositoryListItem) {
  return repository.fullName || repository.name;
}

export function buildRepositoryCountLabel({
  provider,
  visibleRepositoryCount,
  totalCount,
  status,
  canLoadMoreRepositories,
  searchValue,
}: {
  provider: ProviderKey;
  visibleRepositoryCount: number;
  totalCount: number;
  status: ActiveProviderState["status"];
  canLoadMoreRepositories: boolean;
  searchValue: string;
}) {
  if (status !== "ready") {
    return `Checking ${getRepositoryProviderLabel(provider)} repositories.`;
  }

  if (totalCount === 0) {
    return "No repositories available";
  }

  if (searchValue.length > 0) {
    return `Showing ${visibleRepositoryCount} of ${totalCount} matching repositories`;
  }

  if (canLoadMoreRepositories) {
    return `Showing ${visibleRepositoryCount} of ${totalCount} repositories`;
  }

  return `${totalCount} repositories`;
}

export function buildLoadMoreSummary({
  visibleRepositoryCount,
  totalCount,
  canLoadMoreRepositories,
  searchValue,
}: {
  visibleRepositoryCount: number;
  totalCount: number;
  canLoadMoreRepositories: boolean;
  searchValue: string;
}) {
  if (searchValue.length > 0) {
    return `Showing ${visibleRepositoryCount} of ${totalCount} matching repositories`;
  }

  if (canLoadMoreRepositories) {
    return `Showing ${visibleRepositoryCount} of ${totalCount} repositories`;
  }

  return `Showing all ${totalCount} repositories`;
}
