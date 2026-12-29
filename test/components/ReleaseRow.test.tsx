import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string) => text }),
}));

function show(status: string) {
  const release = { id: "r9", projectId: "p1", appName: "shop", buildNumber: 9, status, branch: "main" };
  render(
    <ReleaseRow
      release={release as ComponentProps<typeof ReleaseRow>["release"]}
      currentReleaseId="r9"
      rollbackReleaseId={null}
      onRollback={jest.fn()}
    />,
  );
}

describe("status of a build", () => {
  it.each([
    ["BUILDING", "Building"],
    ["DEPLOYED", "Ready"],
    ["FAILED", "Failed"],
    ["CANCELED", "Canceled"],
  ])("shows %s as %s", (status, label) => {
    show(status);
    expect(screen.getByText("Build #9")).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Build Logs" })).toHaveAttribute("href", "/project/p1/logs?build=r9");
  });
});
