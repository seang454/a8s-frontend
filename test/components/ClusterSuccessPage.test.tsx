import { act, render, screen } from "@testing-library/react";
import { ClusterDeploymentSuccessPageContent } from "@/components/projects/ClusterDeploymentSuccessPageContent";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string, values?: string[]) => (text ?? "").replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "") }),
}));
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: jest.fn() }) }));
jest.mock("@/hooks/useAppDispatch", () => ({ useAppDispatch: () => jest.fn() }));
jest.mock("@/hooks/useAppSelector", () => ({ useAppSelector: (pick: (state: unknown) => unknown) => pick({}) }));
jest.mock("@/lib/cluster-console-client", () => ({ fetchClusterConsoleCredentials: jest.fn(async () => ({ ok: false })) }));
jest.mock("@/store/slices/cluster-deployments-slice", () => ({ loadClusterDeployment: jest.fn() }));
let cluster: Record<string, unknown> | null;
jest.mock("@/store/selectors/cluster-deployments-selectors", () => ({
  selectClusterDeploymentById: () => cluster,
  selectClusterDeploymentDetailLoadingById: () => false,
  selectClusterDeploymentDetailErrorById: () => null,
}));

const open = async () => {
  const view = render(<ClusterDeploymentSuccessPageContent clusterId="shop" />);
  await act(async () => undefined);
  return view;
};

beforeEach(() => {
  window.sessionStorage.setItem("a8s-dbcluster-success:shop", JSON.stringify({ projectName: "shop", engine: "mongodb", version: "8.0", password: "Secret@1" }));
  cluster = {
    clusterId: "shop", name: "shop", engine: "mongodb", releaseName: "shop", namespace: "ws-a", targetClusterName: "cluster-1", status: "DEPLOYED",
    readyPods: 3, totalPods: 3, databaseName: "mydb", username: "databaseAdmin", serviceHost: "shop-mongodb-rs0.ws-a.svc", servicePort: 27017,
    publicHostnames: ["shop-cluster-ws-a.example.test"], publicPort: 443, publicReady: true,
  };
});

it("shows a running cluster with one text to connect", async () => {
  const { container } = await open();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("shop is running");
  expect(container).toHaveTextContent("3 of 3 servers ready");
  expect(container).toHaveTextContent("shop-cluster-ws-a.example.test:443/mydb?authSource=admin&tls=true&directConnection=true");
  expect(screen.getByRole("link", { name: "Open Console" })).toHaveAttribute("href", "/project/shop/console?kind=dbcluster");
  expect(container).not.toHaveTextContent("Secret");
  // what runs, not what was asked for
  expect(container).toHaveTextContent(/7\.0 · Cluster/);
});

it("does not call a cluster ready while servers are missing", async () => {
  cluster = { ...cluster, status: "PROVISIONING", readyPods: 1, statusMessage: "The database is starting." };
  const { container } = await open();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("shop is starting");
  expect(container).toHaveTextContent("1 of 3 servers ready");
  expect(container).toHaveTextContent("The database is starting.");
  expect(screen.queryByRole("link", { name: "Open Console" })).toBeNull();
});
