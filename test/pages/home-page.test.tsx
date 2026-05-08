import { render, screen } from "@testing-library/react";
import HomePage from "@/app/(marketing)/home/page";

jest.mock("@/components/home/HomePageContent", () => ({
  HomePageContent: () => (
    <main data-testid="home-page-content">mocked home page content</main>
  ),
}));

describe("home page", () => {
  it("renders the home page content", async () => {
    render(<HomePage />);

    expect(await screen.findByTestId("home-page-content")).toBeInTheDocument();
    expect(await screen.findByText("mocked home page content")).toBeInTheDocument();
  });
});
