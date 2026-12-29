import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProblemBox } from "@/components/projects/workspace/ProblemBox";
import { redeployLiveMonolithProject } from "@/lib/live-project-client";
import type { Diagnosis } from "@/lib/diagnosis";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/lib/live-project-client", () => ({ redeployLiveMonolithProject: jest.fn() }));
jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) => text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

function show(problem: Partial<Diagnosis["problem"]>, rest: Partial<Diagnosis> = {}, linkToLog?: boolean) {
  render(
    <ProblemBox
      projectId="p1"
      linkToLog={linkToLog}
      diagnosis={{
        source: "app",
        buildNumber: 9,
        stillOnline: false,
        ...rest,
        problem: {
          id: "variable",
          title: "The variable {0} is missing.",
          values: ["STRIPE_KEY"],
          steps: ["Open Environment Variables and add it with its value.", "Click Redeploy."],
          owner: "project",
          action: "environment",
          evidence: "KeyError: 'STRIPE_KEY'",
          ...problem,
        },
      }}
    />,
  );
}

describe("what went wrong", () => {
  it("names the problem, the way out, who can solve it and the line of the log", () => {
    show({});
    expect(screen.getByRole("heading", { name: "The variable STRIPE_KEY is missing." })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Open Environment Variables and add it with its value.",
      "Click Redeploy.",
    ]);
    expect(screen.getByText("You, in your project")).toBeInTheDocument();
    expect(screen.getByText("KeyError: 'STRIPE_KEY'")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Environment Variables" })).toHaveAttribute("href", "/project/p1/environment-variables");
    expect(screen.getByRole("link", { name: "App log" })).toHaveAttribute("href", "/project/p1/logs?view=app");
    expect(screen.queryByText("The previous version is still online.")).toBeNull();
  });

  it("says when A8S is to blame, and starts the deployment again", async () => {
    jest.mocked(redeployLiveMonolithProject).mockResolvedValue({ ok: true } as never);
    show({ owner: "platform", action: "redeploy", evidence: "" }, { source: "build", stillOnline: true });
    expect(screen.getByText("The A8S team")).toBeInTheDocument();
    expect(screen.getByText("The previous version is still online.")).toBeInTheDocument();
    expect(screen.queryByText("This line of the log says it")).toBeNull();
    expect(screen.getByRole("link", { name: "Build log" })).toHaveAttribute("href", "/project/p1/logs");
    fireEvent.click(screen.getByRole("button", { name: "Redeploy" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/project/p1/logs"));
    expect(redeployLiveMonolithProject).toHaveBeenCalledWith("p1");
  });

  it("leads to the New project page when another folder or branch is needed", () => {
    show({ action: "new" }, {}, false);
    expect(screen.getByRole("link", { name: "New project" })).toHaveAttribute("href", "/project/new");
    expect(screen.queryByRole("button", { name: "Redeploy" })).toBeNull();
    expect(screen.queryByRole("link", { name: "App log" })).toBeNull();
  });
});
