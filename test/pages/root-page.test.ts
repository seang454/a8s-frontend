import Home from "@/app/(marketing)/page";
import { permanentRedirect } from "next/navigation";

jest.mock("next/navigation", () => ({
  permanentRedirect: jest.fn(),
}));

describe("app root page", () => {
  it("redirects visitors to /home", () => {
    Home();

    expect(permanentRedirect).toHaveBeenCalledWith("/home");
  });
});
