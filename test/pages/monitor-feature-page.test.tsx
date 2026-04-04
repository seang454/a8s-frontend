import { render, screen } from "@testing-library/react";
import MonitorFeaturePage from "@/app/(marketing)/features/monitor-features/page";

jest.mock("@/components/features", () => ({
  MonitorFeaturePageContent: () => (
    <main data-testid="monitor-feature-page-content">
      mocked monitor feature page content
    </main>
  ),
}));

describe("monitor feature page", () => {
  it("renders the monitor feature page content", () => {
    render(<MonitorFeaturePage />);

    expect(screen.getByTestId("monitor-feature-page-content")).toBeInTheDocument();
    expect(screen.getByText("mocked monitor feature page content")).toBeInTheDocument();
  });
});
