import { renderHook, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { useProjects } from "@/hooks/use-projects";
import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import { normalizeDatabaseDeploymentRecord } from "@/lib/database-deployment-normalize";

jest.mock("@/lib/live-project-client", () => ({
  fetchLiveProjects: async () => ({ ok: true, data: [{ kind: "monolith", id: "app", name: "app", updatedAt: "2026-01-01T00:00:00Z", databaseDeploymentIds: [] }] }),
}));
jest.mock("@/lib/cluster-deployment-client", () => ({ fetchClusterDeployments: async () => ({ ok: true, data: [] }) }));
jest.mock("@/lib/workspace-namespace-client", () => ({ resolveWorkspaceNamespace: async () => "ws" }));
jest.mock("@/lib/database-deployment-client", () => ({ fetchDatabaseDeployments: jest.fn() }));

const answer = fetchDatabaseDeployments as jest.Mock;
const list = async () => {
  const { result } = renderHook(() => useProjects(), {
    wrapper: ({ children }) => <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>,
  });
  await waitFor(() => expect(result.current.projects.length).toBeGreaterThan(0));
  return result.current.projects;
};

describe("the list of projects", () => {
  it("contains the single databases, which come from another service", async () => {
    answer.mockResolvedValue({
      ok: true,
      data: [normalizeDatabaseDeploymentRecord({ id: "d1", name: "My DB", engine: "MONGODB", status: "RUNNING", createdAt: "2026-02-01T00:00:00Z" })],
    });
    const projects = await list();
    expect(projects.map((project) => project.kind)).toEqual(["database", "monolith"]);
    expect(projects[0]).toMatchObject({ id: "my-db", name: "My DB", engine: "mongodb", databaseDeploymentIds: ["d1"], deploymentCount: 1 });
  });

  it("still shows the apps when the databases cannot be read", async () => {
    answer.mockRejectedValueOnce(new Error("offline"));
    expect((await list()).map((project) => project.id)).toEqual(["app"]);
  });
});
