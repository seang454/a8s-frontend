import { render, screen } from "@testing-library/react";
import CliFeaturePage from "@/app/(marketing)/features/cli-features/page";

jest.mock("@/components/features/CliFeaturePageContent", () => ({
  CliFeaturePageContent: () => (
    <main data-testid="cli-feature-page-content">
      mocked cli feature page content
    </main>
  ),
}));

describe("cli feature page", () => {
  it("renders the cli feature page content", async () => {
    render(<CliFeaturePage />);

    expect(
      await screen.findByTestId("cli-feature-page-content"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("mocked cli feature page content"),
    ).toBeInTheDocument();
  });
});
