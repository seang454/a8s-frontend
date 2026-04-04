import { render, screen } from "@testing-library/react";
import ArtifactFeaturePage from "@/app/(marketing)/features/artifact-features/page";

jest.mock("@/components/features", () => ({
  ArtifactFeaturePageContent: () => (
    <main data-testid="artifact-feature-page-content">
      mocked artifact feature page content
    </main>
  ),
}));

describe("artifact feature page", () => {
  it("renders the artifact feature page content", () => {
    render(<ArtifactFeaturePage />);

    expect(screen.getByTestId("artifact-feature-page-content")).toBeInTheDocument();
    expect(screen.getByText("mocked artifact feature page content")).toBeInTheDocument();
  });
});
