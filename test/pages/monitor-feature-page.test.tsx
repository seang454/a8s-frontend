import { render, screen } from "@testing-library/react";
import MonitorFeaturePage from "@/app/(marketing)/features/monitor-features/page";

jest.mock("@/components/features/MonitorFeaturePageContent", () => ({
  MonitorFeaturePageContent: () => (
    <main data-testid="monitor-feature-page-content">
      mocked monitor feature page content
    </main>
  ),
}));

describe("monitor feature page", () => {
  it("renders the monitor feature page content", async () => {
    render(<MonitorFeaturePage />);

    expect(
      await screen.findByTestId("monitor-feature-page-content"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("mocked monitor feature page content"),
    ).toBeInTheDocument();
  });
});
