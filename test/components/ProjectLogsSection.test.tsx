import { act, render, screen } from "@testing-library/react";
import { ProjectLogsSection } from "@/components/projects/workspace/ProjectLogsSection";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) =>
      text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

jest.mock("@/components/logs/EnterpriseLogViewer", () => ({
  EnterpriseLogViewer: ({
    entries,
  }: {
    entries: { id: string; timestamp: string; message: string }[];
  }) => (
    <ul>
      {entries.map((entry) => (
        <li key={entry.id}>{`${entry.timestamp}|${entry.message}`}</li>
      ))}
    </ul>
  ),
}));

type Props = Parameters<typeof ProjectLogsSection>[0];

class FakeEventSource {
  static opened: FakeEventSource[] = [];
  listeners: Record<string, (event: { data: string }) => void> = {};
  onerror: (() => void) | null = null;
  constructor(public url: string) {
    FakeEventSource.opened.push(this);
  }
  addEventListener(name: string, listener: (event: { data: string }) => void) {
    this.listeners[name] = listener;
  }
  close() {}
}

const database = {
  id: "db-1",
  databaseName: "shop",
  username: "app",
  releaseName: "shop-db",
  namespace: "",
  statusLog: null,
  updatedAt: "2026-01-01T00:00:00Z",
};

const monolith = {
  project: { deployUrl: "https://shop.test", branch: "main" },
  releases: [],
};

function mockPods(pods: unknown[], ok = true) {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 500,
    json: async () => (ok ? { namespace: "ns", total: pods.length, pods } : { message: "no access" }),
    text: async () => "",
  }) as unknown as typeof fetch;
}

async function renderFor(props: { databases?: unknown[]; monolith?: unknown }) {
  render(
    <ProjectLogsSection
      databaseDeployments={(props.databases ?? []) as Props["databaseDeployments"]}
      monolithDetail={(props.monolith ?? null) as Props["monolithDetail"]}
      microserviceProject={null}
    />,
  );
  // The old view added an invented line every 1.8 seconds.
  await act(async () => {
    await jest.advanceTimersByTimeAsync(9000);
  });
}

describe("ProjectLogsSection shows only real log lines", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    FakeEventSource.opened = [];
    (global as unknown as { EventSource: unknown }).EventSource = FakeEventSource;
    mockPods([]);
  });
  afterEach(() => jest.useRealTimers());

  it("shows an empty state for an app that was never deployed", async () => {
    await renderFor({ monolith });
    expect(screen.getByText("No logs yet")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("shows an empty state for a database with no pod and no saved log", async () => {
    await renderFor({ databases: [database] });
    expect(screen.getByText("No logs yet")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("shows the saved status log as it was written", async () => {
    await renderFor({
      databases: [{ ...database, statusLog: "[10:20:30] Chart installed\nno time here" }],
    });
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "10:20:30|Chart installed",
      "|no time here",
    ]);
    expect(screen.getByText("Saved")).toBeTruthy();
  });

  it("says it is waiting when the database pod is not running", async () => {
    await renderFor({ databases: [{ ...database, namespace: "ns" }] });
    expect(screen.getByText("Waiting for the database pod")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("says so when the pods cannot be loaded", async () => {
    mockPods([], false);
    await renderFor({ databases: [{ ...database, namespace: "ns" }] });
    expect(screen.getByText("Could not load database logs")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("shows exactly the lines the pod stream sends", async () => {
    mockPods([
      { name: "shop-db-0", phase: "Running", podIP: null, nodeName: null },
    ]);
    await renderFor({ databases: [{ ...database, namespace: "ns" }] });
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(FakeEventSource.opened).toHaveLength(1);
    act(() => FakeEventSource.opened[0].listeners.log({ data: "ready for connections" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("listitem").textContent).toContain("ready for connections");
    expect(screen.getByText("Live")).toBeTruthy();
  });

  it("does not reopen the stream, and so replay old lines, on each pod check", async () => {
    mockPods([
      { name: "shop-db-0", phase: "Running", podIP: null, nodeName: null },
    ]);
    await renderFor({ databases: [{ ...database, namespace: "ns" }] });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(35000);
    });
    expect((global.fetch as jest.Mock).mock.calls.length).toBeGreaterThan(3);
    expect(FakeEventSource.opened).toHaveLength(1);
  });
});
