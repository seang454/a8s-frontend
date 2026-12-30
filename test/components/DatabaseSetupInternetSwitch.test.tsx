import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { DatabaseProjectSetupContent } from "@/components/projects/DatabaseProjectSetupContent";
import { makeStore } from "@/store";
import {
  setProjectSetupDatabaseSetup,
  setProjectSetupProjectName,
} from "@/store/slices/project-setup-slice";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("@/hooks/use-workspace-entitlements", () => ({
  useWorkspaceEntitlements: () => ({ data: { planTier: "PREMIUM", features: { DATABASE_CLUSTER: true } } }),
}));
jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string, values?: string[]) => text.replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? ""), language: "en" }),
}));

// draws on a canvas, which the test browser has not
jest.mock("@/components/logs/EnterpriseLogViewer", () => ({ EnterpriseLogViewer: () => null }));

const sent: Array<Record<string, unknown>> = [];
let ownClusters: Array<Record<string, string>> = [];
let ports: { free: number; ownCluster: boolean } | null = null;

function open(engine: "postgresql" | "mysql" | "redis" | "sqlserver" | "oracle", databasePassword: string, isCluster = false) {
  const store = makeStore();
  store.dispatch(setProjectSetupProjectName("shop"));
  store.dispatch(
    setProjectSetupDatabaseSetup({
      stage: "configure",
      deploymentMode: isCluster ? "cluster" : "single-instance",
      engine,
      version: "17",
      databaseName: engine === "redis" ? "0" : "shop",
      databaseUsername: "shop_user",
      usernameTouched: true,
      databasePassword,
      sizeProfile: "small",
    }),
  );
  render(
    <Provider store={store}>
      <DatabaseProjectSetupContent />
    </Provider>,
  );
}

beforeEach(() => {
  sent.length = 0;
  ports = null;
  ownClusters = [{ id: "1", name: "mine", status: "ACTIVE" }];
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === "POST") sent.push(JSON.parse(String(init.body)));
    return {
      ok: !String(url).includes("public-ports") || ports !== null,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () =>
        init?.method === "POST"
          ? { id: "1", projectName: "shop", status: "PROVISIONING", createdAt: "" }
          : String(url).includes("public-ports")
            ? { first: 31000, last: 31100, ...ports }
            : String(url).startsWith("/api/clusters")
              ? ownClusters
              : [],
    } as unknown as Response;
  }) as typeof fetch;
});

const deploy = async (button = "Deploy Database") => {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(await screen.findByRole("button", { name: button }));
  await waitFor(() => expect(sent).toHaveLength(1));
};

describe("internet access of a new database", () => {
  it("is off unless it is switched on", async () => {
    open("postgresql", "short");
    expect(screen.getByRole("switch")).not.toBeChecked();
    await deploy();
    expect(sent[0].externalAccess).toBe(false);
    expect(sent[0].storageSize).toBe("1Gi"); // what the form shows
  });

  it("needs a strong password when it is on", async () => {
    open("postgresql", "short");
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByText("Use at least 12 characters with upper and lower case letters and a number."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Deploy Database" })).toBeNull();
  });

  it("is sent with a strong password", async () => {
    open("postgresql", "Long-Enough-2026");
    fireEvent.click(screen.getByRole("switch"));
    await deploy();
    expect(sent[0].externalAccess).toBe(true);
  });

  it("works the same for a PostgreSQL cluster", async () => {
    open("postgresql", "Long-Enough-2026", true);
    fireEvent.click(screen.getByRole("switch"));
    await deploy("Deploy Database Cluster");
    expect(sent[0].externalAccess).toBe(true);
    expect(sent[0].deploymentMode).toBe("cluster");
  });

  it("works for every other cluster, too", async () => {
    open("redis", "Long-Enough-2026", true);
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.queryByText(/needs a port of its own/)).toBeNull();
    await deploy("Deploy Database Cluster");
    expect(sent[0].externalAccess).toBe(true);
  });

  it("refuses passwords SQL Server and Oracle would not take, and shows their license", () => {
    open("sqlserver", "onlylowercase");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Use 8+ chars with 3 of: upper, lower, number, symbol.")).toBeInTheDocument();
    cleanup();
    open("oracle", 'has"quote-2026');
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Use 8 to 30 letters, numbers or _ . # + -")).toBeInTheDocument();
    cleanup();
    open("sqlserver", "Long-Enough-2026");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText(/not for production/)).toBeInTheDocument();
  });

  it("shows the free ports, and the firewall note only for the user's own cluster", async () => {
    ports = { free: 98, ownCluster: true };
    open("mysql", "Long-Enough-2026");
    expect(screen.queryByText(/needs a port of its own/)).toBeNull();
    fireEvent.click(screen.getByRole("switch"));
    expect(await screen.findByText(/98 of 101 public ports on this cluster are free/)).toBeInTheDocument();
    expect(screen.getByText(/Open TCP ports 31000-31100 in the firewall/)).toBeInTheDocument();
    await deploy();
    expect(sent[0].externalAccess).toBe(true);
    cleanup();

    ports = { free: 98, ownCluster: false };
    open("mysql", "Long-Enough-2026");
    fireEvent.click(screen.getByRole("switch"));
    await screen.findByText(/98 of 101/);
    expect(screen.queryByText(/firewall/)).toBeNull();
  });

  it("leaves the choice of the shared cluster to the backend", async () => {
    ownClusters = [];
    ports = { free: 98, ownCluster: false };
    open("mysql", "Long-Enough-2026");
    fireEvent.click(screen.getByRole("switch"));
    expect(await screen.findByText(/98 of 101/)).toBeInTheDocument();
    await deploy();
    expect(sent[0]).not.toHaveProperty("targetClusterName");
    expect(sent[0].externalAccess).toBe(true);
    cleanup();

    sent.length = 0;
    open("postgresql", "Long-Enough-2026", true);
    await deploy("Deploy Database Cluster");
    expect(sent[0]).not.toHaveProperty("targetClusterName");
  });

  it("does not go on when all ports are in use", async () => {
    ports = { free: 0, ownCluster: true };
    open("mysql", "Long-Enough-2026");
    fireEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("All public ports of this cluster are in use");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.queryByRole("button", { name: "Deploy Database" })).toBeNull();
    // private is still possible
    fireEvent.click(screen.getByRole("switch"));
    await deploy();
    expect(sent[0].externalAccess).toBe(false);
  });
});
