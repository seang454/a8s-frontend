import { act, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { ProjectLogsSection } from "@/components/projects/workspace/ProjectLogsSection";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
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
  static readonly CLOSED = 2;
  static opened: FakeEventSource[] = [];
  readyState = 1;
  listeners: Record<string, (event: { data: string }) => void> = {};
  onerror: (() => void) | null = null;
  constructor(public url: string) {
    FakeEventSource.opened.push(this);
  }
  addEventListener(name: string, listener: (event: { data: string }) => void) {
    this.listeners[name] = listener;
  }
  close() {
    this.readyState = 2;
  }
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

describe("the build log of a monolith", () => {
  const release = {
    id: "run-10",
    buildNumber: 10,
    queueItemId: "59",
    jenkinsJobName: "monolith-deploy-pipeline",
    logText: null,
    updatedAt: "2026-01-01T00:00:00Z",
  };
  const detail = (status: string, updatedAt = release.updatedAt) =>
    ({ ...monolith, releases: [{ ...release, status, updatedAt }] }) as unknown as Props["monolithDetail"];
  const view = (monolithDetail: Props["monolithDetail"]) => (
    <ProjectLogsSection databaseDeployments={[]} monolithDetail={monolithDetail} microserviceProject={null} />
  );
  const stream = () => FakeEventSource.opened[FakeEventSource.opened.length - 1];
  // Exactly the names MicroservicePipelineController sends.
  const log = (text: string) =>
    act(() => stream().listeners.log({ data: JSON.stringify({ buildNumber: 10, text, offset: 1 }) }));
  const complete = (result: string) =>
    act(() => stream().listeners.complete({ data: JSON.stringify({ buildNumber: 10, result }) }));
  const lostConnection = () => act(() => stream().listeners.error({} as { data: string }));
  const lines = () => screen.queryAllByRole("listitem").map((item) => item.textContent?.split("|")[1]);

  beforeEach(() => {
    localStorage.clear();
    FakeEventSource.opened = [];
    (global as unknown as { EventSource: unknown }).EventSource = FakeEventSource;
  });

  it("shows a finished build and keeps it for the next visit", () => {
    const first = render(view(detail("DEPLOYED")));
    log("Started\nPushing image\n");
    log("Finished: SUCCESS\n");
    complete("SUCCESS");
    expect(lines()).toEqual(["Started", "Pushing image", "Finished: SUCCESS"]);
    expect(screen.queryByText("Could not replay Jenkins logs")).toBeNull();

    first.unmount();
    render(view(detail("DEPLOYED")));
    expect(lines()).toEqual(["Started", "Pushing image", "Finished: SUCCESS"]);
    expect(FakeEventSource.opened).toHaveLength(1);
  });

  it("opens the build that was asked for, and not the newest one", async () => {
    const problem = { id: "code-check", title: "The code check of A8S failed.", values: [], steps: ["Click Redeploy."], owner: "platform", action: "redeploy", evidence: "" };
    global.fetch = jest.fn().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => (url.includes("diagnosis") ? { source: "build", buildNumber: 8, stillOnline: false, problem } : { state: "online" }),
    }));
    const two = {
      project: { ...monolith.project, id: "p1" },
      releases: [
        { ...release, id: "run-9", buildNumber: 9, status: "DEPLOYED" },
        { ...release, id: "run-8", buildNumber: 8, status: "FAILED" },
      ],
    } as unknown as Props["monolithDetail"];
    const page = (releaseId: string | null) => (
      <SWRConfig value={{ provider: () => new Map() }}>
        <ProjectLogsSection databaseDeployments={[]} monolithDetail={two} microserviceProject={null} releaseId={releaseId} />
      </SWRConfig>
    );

    const { rerender } = render(page("run-8"));
    expect(stream().url).toMatch(/build=8\b/);
    expect(screen.getByText("Build #8 on monolith-deploy-pipeline")).toBeInTheDocument();
    expect(screen.getByText("You are looking at build #8. It is not the newest one.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Show the newest build" })).toHaveAttribute("href", "/project/p1/logs");
    expect(screen.getByText("Deployment failed")).toBeInTheDocument();
    expect(await screen.findByText("The code check of A8S failed.")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/projects/live/p1/diagnosis?deployment=run-8", expect.anything());
    // There is nothing left to do about an old build
    expect(screen.queryByRole("button", { name: "Redeploy" })).toBeNull();

    rerender(page(null));
    expect(stream().url).toMatch(/build=9\b/);
    expect(screen.queryByText(/It is not the newest one/)).toBeNull();

    rerender(page("deleted"));
    expect(screen.getByText("Build #9 on monolith-deploy-pipeline")).toBeInTheDocument();
  });

  it("shows each line of a running build once", () => {
    const page = render(view(detail("DEPLOYING")));
    log("one\n");
    log("two\n");
    page.rerender(view(detail("DEPLOYING", "2026-01-01T00:01:00Z")));
    log("three\n");
    expect(lines()).toEqual(["one", "two", "three"]);
    expect(FakeEventSource.opened).toHaveLength(1);

    // After a lost connection the browser connects again and gets the log from the top.
    lostConnection();
    expect(screen.queryByText("Could not replay Jenkins logs")).toBeNull();
    log("one\ntwo\nthree\nfour\n");
    expect(lines()).toEqual(["one", "two", "three", "four"]);
  });

  it("stops and says why when the log cannot be read", () => {
    render(view(detail("DEPLOYED")));
    act(() => stream().listeners.error({ data: JSON.stringify({ message: "Not your build." }) }));
    expect(screen.getByText("Not your build.")).toBeTruthy();
    expect(stream().readyState).toBe(FakeEventSource.CLOSED);
  });

  it("gives up after several lost connections in a row", () => {
    render(view(detail("DEPLOYED")));
    for (let attempt = 0; attempt < 6; attempt++) lostConnection();
    expect(screen.getByText("Could not replay Jenkins logs")).toBeTruthy();
  });
});
