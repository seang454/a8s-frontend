import { act, fireEvent, render, screen } from "@testing-library/react";
import { DeploymentResultBox } from "@/components/projects/workspace/DeploymentResultBox";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) =>
      text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

function answers(...states: object[]) {
  let call = 0;
  global.fetch = jest.fn().mockImplementation(async () => ({
    ok: true,
    json: async () => states[Math.min(call++, states.length - 1)],
  }));
}

const box = (outcome: "success" | "failed" | "canceled", reason?: string) => (
  <DeploymentResultBox projectId="p1" outcome={outcome} buildNumber={23} deployUrl="https://shop.test" reason={reason} />
);
const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

describe("the result of a deployment", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("says nothing about the app of today for an earlier build", async () => {
    answers({ state: "online", status: 200 });
    render(<DeploymentResultBox projectId="p1" outcome="success" buildNumber={8} deployUrl="https://shop.test" older />);
    await wait(10000);
    expect(screen.getByText("This build worked")).toBeInTheDocument();
    expect(screen.getByText("Build #8 is done. A newer build has followed it.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open app" })).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("says online only when the app answers", async () => {
    answers({ state: "waiting" }, { state: "certificate" }, { state: "online", status: 200 });
    render(box("success"));
    await wait(0);
    expect(screen.getByText("Starting the app")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open app" })).not.toBeInTheDocument();
    await wait(5000);
    expect(screen.getByText("Preparing HTTPS")).toBeInTheDocument();
    await wait(5000);
    expect(screen.getByText("Deployed successfully")).toBeInTheDocument();
    expect(screen.getByText("Build #23 is done and the app is online.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open app" })).toHaveAttribute("href", "https://shop.test");
    await wait(60000);
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it("does not call an app that keeps crashing a success, and can be asked again", async () => {
    answers({ state: "waiting" });
    render(box("success"));
    await wait(6 * 60 * 1000);
    expect(screen.getByText("The app does not answer")).toBeInTheDocument();
    expect(screen.queryByText("Deployed successfully")).not.toBeInTheDocument();
    answers({ state: "online", status: 200 });
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    await wait(0);
    expect(screen.getByText("Deployed successfully")).toBeInTheDocument();
  });

  it("says early that an app keeps crashing, and why", async () => {
    global.fetch = jest.fn().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () =>
        url.includes("app-runtime")
          ? { state: "CRASHING", reason: "OOMKilled", exitCode: 137, restarts: 3, pods: [] }
          : { state: "waiting" },
    }));
    render(box("success"));
    await wait(10000);
    expect(screen.getByText("The app keeps crashing")).toBeInTheDocument();
    expect(screen.getByText(/more memory/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "App log" })).toHaveAttribute("href", "/project/p1/logs?view=app");
    await wait(10000);
    expect(screen.getByText("The app keeps crashing")).toBeInTheDocument();
  });

  it("says when the home page is broken", async () => {
    answers({ state: "error", status: 500 });
    render(box("success"));
    await wait(0);
    expect(screen.getByText(/answers with error 500/)).toBeInTheDocument();
  });

  it("gives the reason of a failure and never asks for the app", async () => {
    answers({ state: "online" });
    const { rerender } = render(box("failed", "Set Root Directory to site."));
    await wait(0);
    expect(screen.getByText("Deployment failed")).toBeInTheDocument();
    expect(screen.getByText("Set Root Directory to site.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Project settings" })).toHaveAttribute("href", "/project/p1/settings");
    rerender(box("canceled"));
    expect(screen.getByText("Deployment canceled")).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
