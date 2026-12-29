import { act, fireEvent, render, screen } from "@testing-library/react";
import { ArgoCdDialog } from "@/components/clusters/ArgoCdDialog";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) =>
      text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

const answer = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response;
const cluster = { id: "c1", name: "client" };

describe("ArgoCdDialog", () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });
  afterEach(() => jest.useRealTimers());

  it("shows how the cluster is connected and the saved choice", async () => {
    fetchMock.mockResolvedValue(
      answer({ status: "CONNECTED", route: "BRIDGE", bridgeMode: "ON", message: "Connected to Argo CD through the bridge." }),
    );
    render(<ArgoCdDialog cluster={cluster} onClose={jest.fn()} onChanged={jest.fn()} />);
    expect(await screen.findByText("Connected to Argo CD through the bridge.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Always on/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Connect again" })).toBeEnabled();
  });

  it("starts with Automatic, sends the choice and waits for the real result", async () => {
    jest.useFakeTimers();
    const onChanged = jest.fn();
    let status: unknown = { status: "NOT_CONNECTED", bridgeMode: null, message: "" };
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) =>
      answer(init?.method === "POST" ? { status: "CONNECTING" } : status),
    );
    await act(async () => {
      render(<ArgoCdDialog cluster={cluster} onClose={jest.fn()} onChanged={onChanged} />);
    });
    expect(screen.getByRole("radio", { name: /Automatic/ })).toBeChecked();

    status = { status: "CONNECTING" };
    fireEvent.click(screen.getByRole("radio", { name: /^Off/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    });
    expect(fetchMock).toHaveBeenLastCalledWith("/api/clusters/c1/argocd-agent/connect?bridge=OFF", { method: "POST" });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(4000);
    });
    expect(screen.getByRole("button", { name: "Connecting..." })).toBeDisabled();

    status = { status: "FAILED", route: "DIRECT", bridgeMode: "OFF", message: "This cluster cannot reach Argo CD." };
    await act(async () => {
      await jest.advanceTimersByTimeAsync(4000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("This cluster cannot reach Argo CD.");
    expect(onChanged).toHaveBeenCalledTimes(2);
  });

  it("says why when the connection cannot be read", async () => {
    fetchMock.mockResolvedValue(answer({ message: "Cluster backend service unreachable" }, false));
    render(<ArgoCdDialog cluster={cluster} onClose={jest.fn()} onChanged={jest.fn()} />);
    expect(await screen.findByText("Cluster backend service unreachable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect" })).toBeDisabled();
  });
});
