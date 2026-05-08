import { render, screen } from "@testing-library/react";
import AboutPage from "@/app/(marketing)/about/page";

jest.mock("@/components/about/AboutPageContent", () => ({
  AboutPageContent: () => (
    <main data-testid="about-page-content">mocked about page content</main>
  ),
}));

describe("about page", () => {
  it("renders the about page content", async () => {
    render(<AboutPage />);

    expect(await screen.findByTestId("about-page-content")).toBeInTheDocument();
    expect(await screen.findByText("mocked about page content")).toBeInTheDocument();
  });
});
