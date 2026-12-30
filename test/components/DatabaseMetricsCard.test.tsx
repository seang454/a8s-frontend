import { render, screen, within } from "@testing-library/react";
import { DatabaseMetricsCard } from "@/components/projects/DatabaseMetricsCard";

jest.mock("@/hooks/useDashboardI18n", () => {
  const t = (text: string, values?: string[]) => (text ?? "").replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "");
  return { useDashboardI18n: () => ({ t }) };
});

const answer = (ok: boolean, body: unknown) => {
  global.fetch = jest.fn(async () => ({ ok, status: ok ? 200 : 409, headers: new Map([["content-type", "application/json"]]), json: async () => body, text: async () => JSON.stringify(body) })) as unknown as typeof fetch;
};
const GIB = 1024 ** 3;

describe("DatabaseMetricsCard", () => {
  it("shows the use of each server", async () => {
    answer(true, {
      servers: [
        { name: "shop-0", ready: true, restarts: 2, cpuUsed: 0.25, cpuLimit: 1, memoryUsed: GIB, memoryLimit: 2 * GIB, diskUsed: 19 * GIB, diskSize: 20 * GIB },
        { name: "shop-1", ready: false, restarts: 0, cpuUsed: null, cpuLimit: 1, memoryUsed: null, memoryLimit: null, diskUsed: null, diskSize: null },
      ],
    });
    render(<DatabaseMetricsCard deploymentId="1" />);
    const first = within(await screen.findByRole("region", { name: "shop-0" }));
    expect(first.getByText("250m of 1")).toBeInTheDocument();
    expect(first.getByText("1 GiB of 2 GiB")).toBeInTheDocument();
    expect(first.getByRole("meter", { name: "Disk" })).toHaveAttribute("aria-valuenow", "95");
    // unknown is not the same as nothing
    const second = within(screen.getByRole("region", { name: "shop-1" }));
    expect(second.getByText("Not measured, limit 1")).toBeInTheDocument();
    expect(second.queryByRole("meter")).toBeNull();
    expect(second.getByText("Not ready")).toBeInTheDocument();
  });

  it("says why there is nothing to see", async () => {
    answer(false, { message: "The cluster cannot be reached right now, so its use is not known." });
    render(<DatabaseMetricsCard deploymentId="1" />);
    expect(await screen.findByText(/cannot be reached/)).toBeInTheDocument();
  });
});
