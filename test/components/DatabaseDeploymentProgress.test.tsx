import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { DatabaseDeploymentProgress } from "@/components/projects/DatabaseDeploymentProgress";
import { useDeploymentLog } from "@/hooks/useDeploymentLog";
import { logLevelOf, savedDeploymentStage, splitTraceId } from "@/lib/database-deployment-progress";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: string[]) => text.replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? ""),
  }),
}));
// draws on a canvas, which the test browser has not
jest.mock("@/components/logs/EnterpriseLogViewer", () => ({
  EnterpriseLogViewer: ({ entries }: { entries: Array<{ id: string; message: string }> }) => (
    <pre>{entries.map((entry) => entry.message).join("\n")}</pre>
  ),
}));

const TRACE = "b268f0ba-4523-45a7-bbfc-5c0620d96530";
const base = { projectName: "shop", engine: "mongodb", version: "8.0", title: "Deploying database", status: "", entries: [] };
const stages = () => screen.getAllByRole("listitem").map((item) => item.textContent?.replace(/^\d/, ""));

describe("progress of a new database", () => {
  it("marks what is done, running and still to come", () => {
    render(<DatabaseDeploymentProgress {...base} phase="running" stage={1} />);
    expect(stages()).toEqual([
      "Saving the requestDone", "Creating on the clusterRunning", "Starting the databasePending",
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows where it stopped, and the trace ID apart from the text", () => {
    render(
      <DatabaseDeploymentProgress
        {...base} phase="error" stage={0} error={`An unexpected internal error occurred. Trace ID: ${TRACE}`}
      />,
    );
    expect(stages()[0]).toBe("Saving the requestFailed");
    const alert = within(screen.getByRole("alert"));
    expect(alert.getByText("Stopped at: Saving the request")).toBeInTheDocument();
    expect(alert.getByText(TRACE)).toBeInTheDocument();
    expect(alert.getByRole("button", { name: "Copy Trace ID" })).toBeInTheDocument();
    expect(alert.queryByText(/unexpected internal error/)).toBeNull();
  });

  it("shows other reasons as they are, without a trace ID", () => {
    render(<DatabaseDeploymentProgress {...base} phase="error" stage={0} error="This name is too long." />);
    expect(screen.getByText("This name is too long.")).toBeInTheDocument();
    expect(screen.queryByText("Trace ID")).toBeNull();
  });

  it("filters the log by kind and text", () => {
    const entries = [
      { id: "1", level: "info" as const, message: "The database is starting." },
      { id: "2", level: "error" as const, message: "The database starts but stops again." },
    ];
    render(<DatabaseDeploymentProgress {...base} phase="running" stage={2} entries={entries} />);
    fireEvent.click(screen.getByRole("button", { name: /Error/ }));
    expect(screen.queryByText(/is starting/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /All/ }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "nothing like this" } });
    expect(screen.getByText("No log lines match.")).toBeInTheDocument();
  });
});

describe("log of a new database", () => {
  it("keeps the time a line was first seen, and logs a state again when it comes back", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 0, 1, 12, 0, 0));
    const { result, rerender } = renderHook(({ lines }) => useDeploymentLog(lines), { initialProps: { lines: ["starting"] } });
    const first = result.current[0].timestamp;
    act(() => jest.setSystemTime(new Date(2026, 0, 1, 12, 5, 0)));
    rerender({ lines: ["stopped"] });
    rerender({ lines: ["starting"] });
    expect(result.current.map((entry) => entry.message)).toEqual(["starting", "stopped", "starting"]);
    expect(result.current[0].timestamp).toBe(first);
    expect(result.current[1].timestamp).not.toBe(first);
    jest.useRealTimers();
  });

  it("reads messages of the backend", () => {
    expect(splitTraceId(`Oops. Trace ID: ${TRACE}`)).toEqual({ message: "Oops.", traceId: TRACE });
    expect(savedDeploymentStage("Waiting for the cluster to create the database.")).toBe(1);
    expect(savedDeploymentStage("The database is starting.")).toBe(2);
    expect(logLevelOf("The database starts but stops again.")).toBe("error");
    expect(logLevelOf("The database is starting.")).toBe("info");
  });
});
