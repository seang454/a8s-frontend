import { toast } from "sonner";
import { deleteClusterDeploymentById } from "@/lib/cluster-deployment-client";
import { deleteDatabaseDeploymentById } from "@/lib/database-deployment-client";

jest.mock("sonner", () => ({ toast: { warning: jest.fn() } }));

const answer = (status: number, body: unknown) => {
  const response = {
    ok: status < 300,
    status,
    headers: new Map([["content-type", "application/json"]]),
    json: async () => body,
    text: async () => JSON.stringify(body),
    clone: () => response,
  };
  global.fetch = jest.fn(async () => response) as unknown as typeof fetch;
};

beforeEach(() => jest.clearAllMocks());

it("tells when the disks of a deleted database are still there", async () => {
  answer(200, { disksDeleted: false });
  expect((await deleteDatabaseDeploymentById("1")).ok).toBe(true);
  expect((await deleteClusterDeploymentById("ws-a", "shop")).ok).toBe(true);
  expect(toast.warning).toHaveBeenCalledTimes(2);
});

it("says nothing more when the disks are gone or nothing was deleted", async () => {
  answer(200, { disksDeleted: true });
  await deleteDatabaseDeploymentById("1");
  answer(503, { message: "GitHub is down" });
  expect((await deleteDatabaseDeploymentById("1")).message).toBe("GitHub is down");
  expect(toast.warning).not.toHaveBeenCalled();
});
