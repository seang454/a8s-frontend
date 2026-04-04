import { render, screen } from "@testing-library/react";
import HomePage from "@/app/(marketing)/home/page";

jest.mock("@/components/home", () => ({
  HomePageContent: () => (
    <main data-testid="home-page-content">mocked home page content</main>
  ),
}));

describe("home page", () => {
  it("renders the home page content", () => {
    render(<HomePage />);

    expect(screen.getByTestId("home-page-content")).toBeInTheDocument();
    expect(screen.getByText("mocked home page content")).toBeInTheDocument();
  });
});
