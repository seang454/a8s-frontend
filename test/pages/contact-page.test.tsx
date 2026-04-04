import { render, screen } from "@testing-library/react";
import ContactPage from "@/app/(marketing)/contact/page";

jest.mock("@/components/contact", () => ({
  ContactPageContent: () => (
    <main data-testid="contact-page-content">mocked contact page content</main>
  ),
}));

describe("contact page", () => {
  it("renders the contact page content", () => {
    render(<ContactPage />);

    expect(screen.getByTestId("contact-page-content")).toBeInTheDocument();
    expect(screen.getByText("mocked contact page content")).toBeInTheDocument();
  });
});
