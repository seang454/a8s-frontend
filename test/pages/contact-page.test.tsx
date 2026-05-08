import { render, screen } from "@testing-library/react";
import ContactPage from "@/app/(marketing)/contact/page";

jest.mock("@/components/contact/ContactPageContent", () => ({
  ContactPageContent: () => (
    <main data-testid="contact-page-content">mocked contact page content</main>
  ),
}));

describe("contact page", () => {
  it("renders the contact page content", async () => {
    render(<ContactPage />);

    expect(await screen.findByTestId("contact-page-content")).toBeInTheDocument();
    expect(await screen.findByText("mocked contact page content")).toBeInTheDocument();
  });
});
