import { act, fireEvent, render, screen } from "@testing-library/react";
import { ClusterOperationsPanel } from "@/components/projects/ClusterOperationsPanel";
import { DatabaseOperationsPanel } from "@/components/projects/DatabaseOperationsPanel";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

jest.mock("@/hooks/useDashboardI18n", () => {
  const t = (text: string, values?: string[]) => (text ?? "").replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "");
  return { useDashboardI18n: () => ({ t }) };
});
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/hooks/useAppDispatch", () => ({ useAppDispatch: () => jest.fn() }));
jest.mock("@/hooks/useAppSelector", () => ({
  useAppSelector: (read: (state: unknown) => unknown) => read({ databaseBackups: { settingsByDeploymentId: {}, loadingById: {} } }),
}));

const answers: Record<string, unknown> = {
  "rotate-password": { password: "Generated-Pass-1", message: "ok" },
};
const calls = () => (global.fetch as jest.Mock).mock.calls.map(([url, init]) => [url, init?.method, JSON.parse(init?.body ?? "{}")]);

beforeEach(() => {
  jest.useFakeTimers();
  global.fetch = jest.fn(async (url: string) => {
    const body = answers[url.split("/").pop() ?? ""] ?? { status: "UPDATING" };
    return { ok: true, status: 200, headers: new Map([["content-type", "application/json"]]), json: async () => body, text: async () => JSON.stringify(body) };
  }) as unknown as typeof fetch;
});
afterEach(() => jest.useRealTimers());

const show = async (panel: React.ReactElement) => {
  render(panel);
  await act(async () => void jest.runAllTimers());
};
const click = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

const single = (fields: Partial<DatabaseDeploymentRecord> = {}) =>
  ({ id: "1", engine: "mongodb", version: "7.0", projectName: "shop", storageSize: "1Gi", profile: "MEDIUM_2C_4G", networkPolicyEnabled: false, ...fields }) as DatabaseDeploymentRecord;
const cluster = (fields: Partial<ClusterConfigRecord> = {}) =>
  ({ clusterId: "ha", name: "ha", namespace: "ws", engine: "postgresql", storage: "4Gi", instances: 3, version: "17", ...fields }) as ClusterConfigRecord;

describe("operations of a database", () => {
  it("changes the size and leaves the network of a public database alone", async () => {
    await show(<DatabaseOperationsPanel deployment={single({ publicPort: 443 })} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("Everyone with the password")).toBeInTheDocument();
    await click("Medium"); // the saved size, not a guess from the disk
    await act(async () => void fireEvent.click(screen.getByRole("option", { name: "Large" })));
    await click("Save changes");
    expect(calls()).toEqual([["/api/database-deployments/1", "PATCH", { sizeProfile: "large" }]]);
  });

  it("shows a new password once it works", async () => {
    await show(<DatabaseOperationsPanel deployment={single()} />);
    await click(/^Password rotation/);
    await click("Rotate password");
    expect(screen.getByText("Generated-Pass-1")).toBeInTheDocument();
  });

  it("offers no clone while there are no backups", async () => {
    await show(<DatabaseOperationsPanel deployment={single()} />);
    expect(screen.queryByRole("button", { name: /Clone from backup/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Version upgrade/ })).toBeInTheDocument();
  });

  it("changes the servers of a cluster", async () => {
    await show(<ClusterOperationsPanel cluster={cluster()} />);
    await click("3");
    await act(async () => void fireEvent.click(screen.getByRole("option", { name: "5" })));
    await click("Save changes");
    const [url, method, body] = calls()[0];
    expect([url, method]).toEqual(["/api/cluster-deployments/ws/ha", "PATCH"]);
    expect(body).toMatchObject({ sizeProfile: "small", instances: 5, size: { cpuRequest: "200m", memoryLimit: "1Gi" } });

    await click(/^Password rotation/);
    await click("Rotate password");
    expect(screen.getByText("Generated-Pass-1")).toBeInTheDocument();
  });

  it("offers a Redis cluster only what works", async () => {
    await show(<ClusterOperationsPanel cluster={cluster({ engine: "redis" })} />);
    for (const missing of [/Password rotation/, /Version upgrade/, /Clone from backup/]) {
      expect(screen.queryByRole("button", { name: missing })).toBeNull();
    }
    expect(screen.queryByRole("button", { name: "3" })).toBeNull();
  });
});
