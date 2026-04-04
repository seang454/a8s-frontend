import { render, screen } from "@testing-library/react";
import CliFeaturePage from "@/app/(marketing)/features/cli-features/page";

jest.mock("@/components/features", () => ({
  CliFeaturePageContent: () => (
    <main data-testid="cli-feature-page-content">
      mocked cli feature page content
    </main>
  ),
}));

describe("cli feature page", () => {
  it("renders the cli feature page content", () => {
    render(<CliFeaturePage />);

    expect(screen.getByTestId("cli-feature-page-content")).toBeInTheDocument();
    expect(screen.getByText("mocked cli feature page content")).toBeInTheDocument();
  });
});
