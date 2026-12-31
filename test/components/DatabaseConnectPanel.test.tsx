import { act, fireEvent, render, screen } from "@testing-library/react";
import { DatabaseConnectPanel, OneTimePassword } from "@/components/projects/DatabaseConnectPanel";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string, values?: string[]) => text.replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "") }),
}));

const writeText = jest.fn(async () => undefined);
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

const database = (fields: Partial<DatabaseDeploymentRecord> = {}) =>
  ({
    engine: "mongodb",
    databaseName: "shop",
    username: "shop_user",
    serviceHost: "x.ws.svc",
    servicePort: 27017,
    publicHostnames: ["shop-db.example.test"],
    publicPort: 443,
    publicReady: true,
    ...fields,
  }) as DatabaseDeploymentRecord;

const click = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

describe("DatabaseConnectPanel", () => {
  it("copies a text that works at once, and never shows the password in it", async () => {
    const { container } = render(<DatabaseConnectPanel deployment={database()} password="Secret@1" />);
    expect(container).not.toHaveTextContent(/Secret/);
    await click("Copy Connection string");
    expect(writeText).toHaveBeenCalledWith(
      "mongodb://shop_user:Secret%401@shop-db.example.test:443/shop?authSource=shop&tls=true",
    );
    expect(container).not.toHaveTextContent(/Secret/);
  });

  it("switches to the address inside the cluster", async () => {
    render(<DatabaseConnectPanel deployment={database()} password={null} />);
    await click("Inside the cluster");
    await click("Copy Connection string");
    expect(writeText).toHaveBeenCalledWith("mongodb://shop_user:<password>@x.ws.svc:27017/shop?authSource=shop");
  });

  it("sends DBeaver users to the address it understands", () => {
    const { rerender } = render(<DatabaseConnectPanel deployment={database({ engine: "mysql", publicPort: 31000 })} password={null} />);
    expect(screen.getByText(/For DataGrip or DBeaver, copy the JDBC URL below/)).toBeInTheDocument();
    rerender(<DatabaseConnectPanel deployment={database()} password={null} />);
    expect(screen.queryByText(/DBeaver/)).toBeNull();
  });

  it("says when the public address does not work yet", () => {
    const { rerender } = render(<DatabaseConnectPanel deployment={database()} password={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("The address works.");
    rerender(<DatabaseConnectPanel deployment={database({ publicReady: false })} password={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("being prepared");
  });

  it("offers a private database only inside the cluster", () => {
    render(<DatabaseConnectPanel deployment={database({ publicHostnames: [], publicPort: null })} password={null} />);
    expect(screen.queryByRole("button", { name: "From the internet" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Only apps in the same cluster can connect.");
  });

  it("hides the password until asked, but copies it anyway", async () => {
    const { container } = render(<OneTimePassword password="Secret@1" />);
    expect(container).not.toHaveTextContent("Secret@1");
    await click("Copy Password");
    expect(writeText).toHaveBeenCalledWith("Secret@1");
    await click("Show password");
    expect(container).toHaveTextContent("Secret@1");
  });
});
