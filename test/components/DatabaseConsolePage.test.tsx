import { act, fireEvent, render, screen } from "@testing-library/react";
import { DatabaseConsolePageContent } from "@/components/projects/DatabaseConsolePageContent";
import { hasConsole } from "@/lib/single-database";

jest.mock("@/hooks/useDashboardI18n", () => {
  const t = (text: string, values?: string[]) => (text ?? "").replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "");
  return { useDashboardI18n: () => ({ t }) };
});
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));

const deployment = { id: "1", engine: "postgresql", status: "RUNNING", projectName: "shop", databaseName: "mydb", username: "app", serviceHost: "shop", servicePort: 5432 };
const table = { columns: [{ id: "name", label: "name", type: "text" }], rows: [{ name: "Sokha" }] };
let answers: Record<string, unknown>;

beforeEach(() => {
  answers = {
    "database-deployments": [deployment, { ...deployment, id: "2", engine: "oracle", databaseName: "other" }],
    "1": deployment,
    credentials: { ...deployment, password: null },
    namespaces: { engine: "postgresql", scopeLabel: "Schemas", items: [{ id: "public", label: "public", type: "schema" }] },
    objects: { engine: "postgresql", namespace: "public", scopeLabel: "Tables", items: [{ id: "users", label: "users", type: "table", namespace: "public" }] },
    data: { ...table, objectName: "users", hasMore: false, pageSize: 50 },
    query: { ...table, rows: [{ name: "Dara" }], resultSet: true },
  };
  global.fetch = jest.fn(async (url: string) => {
    const body = answers[String(url).split("?")[0].split("/").pop() ?? ""];
    const ok = !(body instanceof Error);
    const json = ok ? body : { message: (body as Error).message };
    return { ok, status: ok ? 200 : 409, headers: new Map([["content-type", "application/json"]]), json: async () => json, text: async () => JSON.stringify(json) };
  }) as unknown as typeof fetch;
});

const open = async () => {
  render(<DatabaseConsolePageContent deploymentId="1" />);
  await act(async () => void (await new Promise((done) => setTimeout(done, 50))));
};
const type = (text: string) => fireEvent.change(document.querySelector("textarea.console-editor-textarea") as Element, { target: { value: text } });

it("is offered only for databases that A8S can look into", () => {
  for (const engine of ["postgresql", "MYSQL", "mongodb", "redis"]) expect(hasConsole(engine)).toBe(true);
  for (const engine of ["oracle", "sqlserver", "cassandra", "", null]) expect(hasConsole(engine)).toBe(false);
});

it("shows the tables, their rows and the answer to a query", async () => {
  await open();
  expect(screen.getAllByText("users").length).toBeGreaterThan(0);
  type("select 1");
  await act(async () => void fireEvent.keyDown(document.querySelector("textarea.console-editor-textarea") as Element, { key: "Enter", ctrlKey: true }));
  expect(screen.getByText("Dara")).toBeInTheDocument();
  const [url, init] = (global.fetch as jest.Mock).mock.calls.find(([, options]) => options?.method === "POST");
  expect(url).toContain("/1/console/query");
  expect(JSON.parse(init.body)).toEqual({ query: "select 1" });
});

it("opens a cluster through its own address", async () => {
  answers.deployment = { ...deployment, id: "shop-1", deploymentMode: "cluster", databaseName: "clusterdb" };
  render(<DatabaseConsolePageContent clusterId="shop-1" clusterNamespace="ws-a" />);
  await act(async () => void (await new Promise((done) => setTimeout(done, 50))));
  expect(screen.getAllByText("users").length).toBeGreaterThan(0);
  const urls = (global.fetch as jest.Mock).mock.calls.map(([url]) => String(url));
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.filter((url) => !url.includes("/api/cluster-deployments/ws-a/shop-1/console/"))).toEqual([]);
});

it("keeps the page when a table cannot be read", async () => {
  answers.data = new Error("permission denied for table users");
  await open();
  expect(screen.getByRole("alert")).toHaveTextContent("permission denied for table users");
  type("select 2");
  expect(screen.getByDisplayValue("select 2")).toBeInTheDocument();
});
