import { render, screen } from "@testing-library/react";
import { DatabaseInternetAccessCard } from "@/components/projects/DatabaseInternetAccessCard";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string, values?: string[]) => text.replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "") }),
}));

let ownCluster = true;
beforeEach(() => {
  ownCluster = true;
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ first: 31000, last: 31100, free: 98, ownCluster }),
  })) as unknown as typeof fetch;
});

const database = (fields: Partial<DatabaseDeploymentRecord>) =>
  ({
    engine: "postgresql",
    databaseName: "shop",
    username: "shop_user",
    publicHostnames: ["shop-db.example.test"],
    publicPort: 443,
    ...fields,
  }) as DatabaseDeploymentRecord;

describe("DatabaseInternetAccessCard", () => {
  it("calls the address reachable only when it was seen working", () => {
    const { rerender } = render(<DatabaseInternetAccessCard deployment={database({ publicReady: true })} />);
    expect(screen.getByRole("status")).toHaveTextContent("Reachable");
    for (const publicReady of [false, null, undefined]) {
      rerender(<DatabaseInternetAccessCard deployment={database({ publicReady })} />);
      expect(screen.getByRole("status")).toHaveTextContent("Not reachable yet");
    }
  });

  it("points to the firewall only when a port of its own does not answer", async () => {
    const mysql = { targetClusterName: "cluster-1", engine: "mysql", publicPort: 31000, publicReady: false, status: "RUNNING" };
    const { rerender } = render(<DatabaseInternetAccessCard deployment={database(mysql)} />);
    expect(await screen.findByText(/Nothing answers on port 31000.*31000-31100/)).toBeInTheDocument();
    for (const other of [{ publicReady: true }, { status: "PROVISIONING" }, { engine: "redis", publicPort: 443 }]) {
      rerender(<DatabaseInternetAccessCard deployment={database({ ...mysql, ...other })} />);
      expect(screen.queryByText(/Nothing answers/)).toBeNull();
    }
  });

  it("does not send the user of a shared cluster to a firewall", async () => {
    ownCluster = false;
    render(
      <DatabaseInternetAccessCard
        deployment={database({
          targetClusterName: "cluster-1", engine: "mysql", publicPort: 31000, publicReady: false, status: "RUNNING",
        })}
      />,
    );
    expect(await screen.findByText(/shared cluster, so contact A8S/)).toBeInTheDocument();
    expect(screen.queryByText(/firewall/)).toBeNull();
  });

  it("shows no address for a private database", () => {
    render(<DatabaseInternetAccessCard deployment={database({ publicHostnames: [], publicPort: null })} />);
    expect(screen.getByRole("status")).toHaveTextContent("Private");
    expect(screen.queryByText(/443/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
