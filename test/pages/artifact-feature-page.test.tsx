import { render, screen } from "@testing-library/react";
import ArtifactFeaturePage from "@/app/(marketing)/features/artifact-features/page";

jest.mock("@/components/features/ArtifactFeaturePageContent", () => ({
  ArtifactFeaturePageContent: () => (
    <main data-testid="artifact-feature-page-content">
      mocked artifact feature page content
    </main>
  ),
}));

describe("artifact feature page", () => {
  it("renders the artifact feature page content", async () => {
    render(<ArtifactFeaturePage />);

    expect(
      await screen.findByTestId("artifact-feature-page-content"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("mocked artifact feature page content"),
    ).toBeInTheDocument();
  });
});
