import FeaturesPage from "@/app/(marketing)/features/page";
import { permanentRedirect } from "next/navigation";

jest.mock("next/navigation", () => ({
  permanentRedirect: jest.fn(),
}));

describe("features root page", () => {
  it("redirects visitors to the deployment features page", () => {
    FeaturesPage();

    expect(permanentRedirect).toHaveBeenCalledWith(
      "/features/deployment-features",
    );
  });
});
