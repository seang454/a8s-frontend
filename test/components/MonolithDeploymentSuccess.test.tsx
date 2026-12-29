import { render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { MonolithDeploymentSuccessPageContent } from "@/components/projects/MonolithDeploymentSuccessPageContent";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/hooks/useAppSelector", () => ({ useAppSelector: () => "" }));
jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) => text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));
jest.mock("@/lib/live-project-client", () => ({
  redeployLiveMonolithProject: jest.fn(),
  fetchLiveApplicationProjectDetail: async () => ({
    ok: true,
    data: { kind: "monolith", project: { name: "shop", deployUrl: "https://shop.test" } },
  }),
}));

const pod = { name: "shop-1", ready: false, status: "Running", reason: "", exitCode: null, restarts: 0, createdAt: "2026" };
const diagnosis = {
  source: "app",
  buildNumber: 1,
  stillOnline: false,
  problem: { id: "laravel-key", title: "The variable APP_KEY is missing.", values: [], steps: ["Click Redeploy."], owner: "project", action: "environment", evidence: "" },
};

function show(runtime: object, found: object = {}) {
  global.fetch = jest.fn().mockImplementation(async (url: string) => ({
    ok: true,
    json: async () => (url.includes("app-runtime") ? { reason: "", exitCode: null, restarts: 0, pods: [], ...runtime } : found),
  }));
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MonolithDeploymentSuccessPageContent projectId="p1" projectName="shop" repositoryName="x/shop" />
    </SWRConfig>,
  );
}

describe("the page after the first build that worked", () => {
  it("calls an app live when it really runs", async () => {
    show({ state: "RUNNING", pods: [{ ...pod, ready: true }] });
    expect(await screen.findByText("is live")).toBeInTheDocument();
    expect(screen.getByText("1/1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Visit live app" })).toHaveAttribute("href", "https://shop.test");
    expect(screen.queryByText("What went wrong")).toBeNull();
  });

  it("says what is wrong when the app does not start", async () => {
    show({ state: "STARTING", pods: [pod] }, diagnosis);
    expect(await screen.findByText("The variable APP_KEY is missing.")).toBeInTheDocument();
    expect(screen.getByText("is built, but does not run")).toBeInTheDocument();
    expect(screen.getByText("0/1")).toBeInTheDocument();
    expect(screen.getAllByText("Not running").length).toBeGreaterThan(0);
    expect(screen.queryByText("is live")).toBeNull();
    expect(screen.queryByText("Synced & healthy")).toBeNull();
    expect(screen.queryByRole("link", { name: "Visit live app" })).toBeNull();
  });

  it.each([
    ["NONE", "is built and starts now"],
    ["UNKNOWN", "is built"],
  ])("does not promise anything while the cluster says %s", async (state, title) => {
    show({ state });
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.queryByText("What went wrong")).toBeNull();
    expect(screen.queryByRole("link", { name: "Visit live app" })).toBeNull();
  });
});
