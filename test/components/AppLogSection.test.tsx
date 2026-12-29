import { render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { AppLogSection } from "@/components/projects/workspace/AppLogSection";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) => text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));
jest.mock("@/components/logs/EnterpriseLogViewer", () => ({
  EnterpriseLogViewer: ({ entries }: { entries: { id: string; message: string }[] }) => (
    <ul>{entries.map((entry) => <li key={entry.id}>{entry.message}</li>)}</ul>
  ),
}));

const pod = { name: "shop-1", ready: false, status: "Running", reason: "CrashLoopBackOff", exitCode: 3, restarts: 4, createdAt: "2026" };

function show(runtime: object, log: object = { logs: "", error: "" }) {
  global.fetch = jest.fn().mockImplementation(async (url: string) => ({
    ok: true,
    json: async () => (url.includes("app-runtime") ? runtime : log),
  }));
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AppLogSection projectId="p1" />
    </SWRConfig>,
  );
}

describe("the log of an app", () => {
  it("shows why a crashing app stops, and what it wrote", async () => {
    show({ state: "CRASHING", reason: "CrashLoopBackOff", exitCode: 3, restarts: 4, pods: [pod] }, { logs: "starting\n\nDJANGO_SETTINGS_MODULE is missing\n", error: "" });
    expect(await screen.findByText("DJANGO_SETTINGS_MODULE is missing")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("The app keeps crashing")).toBeInTheDocument();
    expect(screen.getByText(/exit code 3\. Restarts so far: 4/)).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/projects/live/p1/app-logs?podName=shop-1", expect.anything());
  });

  it.each([
    ["NONE", [], "The app is not installed yet"],
    ["UNKNOWN", [], "The cluster does not answer"],
    ["RUNNING", [{ ...pod, ready: true }], "The app has not written anything yet"],
  ])("says so when there is no log: %s", async (state, pods, text) => {
    show({ state, reason: "", exitCode: null, restarts: 0, pods });
    await waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());
  });
});
