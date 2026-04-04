import { render, screen } from "@testing-library/react";
import AboutPage from "@/app/(marketing)/about/page";

jest.mock("@/components/about", () => ({
  AboutPageContent: () => (
    <main data-testid="about-page-content">mocked about page content</main>
  ),
}));

describe("about page", () => {
  it("renders the about page content", () => {
    render(<AboutPage />);

    expect(screen.getByTestId("about-page-content")).toBeInTheDocument();
    expect(screen.getByText("mocked about page content")).toBeInTheDocument();
  });
});
