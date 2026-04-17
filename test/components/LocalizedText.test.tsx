import { render } from "@testing-library/react";
import { LocalizedText } from "@/components/LocalizedText";

describe("LocalizedText", () => {
  it("renders nothing when text is missing", () => {
    const { container, rerender } = render(<LocalizedText text={undefined} />);

    expect(container).toBeEmptyDOMElement();

    rerender(<LocalizedText text={null} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<LocalizedText text="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("applies language metadata to Khmer and Latin segments", () => {
    const { container } = render(
      <LocalizedText text="Hello សួស្តី API/docs!" />,
    );

    const outer = container.firstElementChild as HTMLElement;
    const segments = Array.from(outer.children) as HTMLElement[];

    const helloSegment = segments.find((segment) => segment.textContent === "Hello");
    const khmerSegment = segments.find((segment) => segment.textContent === "សួស្តី");
    const techSegment = segments.find((segment) => segment.textContent === "API/docs");
    const punctuationSegment = segments.find((segment) => segment.textContent === "!");

    expect(helloSegment).toHaveAttribute("lang", "en");
    expect(helloSegment).toHaveStyle({
      fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
    });

    expect(khmerSegment).toHaveAttribute("lang", "km");
    expect(khmerSegment).toHaveStyle({
      fontFamily:
        "var(--font-body-khmer), var(--font-poppins), Arial, Helvetica, sans-serif",
    });

    expect(techSegment).toHaveAttribute("lang", "en");
    expect(techSegment).toHaveStyle({
      fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
    });

    expect(punctuationSegment).toHaveAttribute("lang", "en");
    expect(punctuationSegment).toHaveStyle({
      fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
    });
  });
});
