import Home from "@/app/page";
import { redirect } from "next/navigation";

jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
}));

describe("app root page", () => {
  it("redirects visitors to /home", () => {
    Home();

    expect(redirect).toHaveBeenCalledWith("/home");
  });
});
