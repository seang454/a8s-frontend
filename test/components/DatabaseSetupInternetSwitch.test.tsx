import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  useWorkspaceEntitlements: () => ({ data: null }),
}));
jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string) => text, language: "en" }),
}));

const sent: Array<Record<string, unknown>> = [];

function open(engine: "postgresql" | "mysql", databasePassword: string) {
  const store = makeStore();
  store.dispatch(setProjectSetupProjectName("shop"));
  store.dispatch(
    setProjectSetupDatabaseSetup({
      stage: "configure",
      engine,
      version: engine === "mysql" ? "8.4" : "17",
      databaseName: "shop",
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
  global.fetch = jest.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === "POST") sent.push(JSON.parse(String(init.body)));
    return {
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => (init?.method === "POST" ? { id: "1", projectName: "shop", status: "PROVISIONING", createdAt: "" } : []),
    } as unknown as Response;
  }) as typeof fetch;
});

const deploy = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(await screen.findByRole("button", { name: "Deploy Database" }));
  await waitFor(() => expect(sent).toHaveLength(1));
};

describe("internet access of a new database", () => {
  it("is off unless it is switched on", async () => {
    open("postgresql", "short");
    expect(screen.getByRole("switch")).not.toBeChecked();
    await deploy();
    expect(sent[0].externalAccess).toBe(false);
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

  it("cannot be switched on for MySQL", () => {
    open("mysql", "Long-Enough-2026");
    expect(screen.getByRole("switch")).toBeDisabled();
    expect(screen.getByText("Available for PostgreSQL, MongoDB and Redis.")).toBeInTheDocument();
  });
});
