import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PublicRepositoryField } from "@/components/projects/repository-selection/PublicRepositoryField";

jest.mock("@/hooks/useDashboardI18n", () => ({ useDashboardI18n: () => ({ t: (text: string) => text }) }));

const button = () => screen.getByRole("button");
const type = (value: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });

describe("deploying a public repository without an account", () => {
  it("hands over the repository that was found", async () => {
    const repository = { provider: "github", fullName: "laravel/laravel", defaultBranch: "13.x" };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => repository });
    const onFound = jest.fn();
    render(<PublicRepositoryField onFound={onFound} />);
    expect(button()).toBeDisabled();
    type(" https://github.com/laravel/laravel ");
    fireEvent.click(button());
    await waitFor(() => expect(onFound).toHaveBeenCalledWith(repository));
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/public-repository?url=https%3A%2F%2Fgithub.com%2Flaravel%2Flaravel", expect.anything());
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("says why a repository cannot be used, until the address changes", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({ message: "It is private." }) });
    const onFound = jest.fn();
    render(<PublicRepositoryField onFound={onFound} />);
    type("github.com/a/b");
    fireEvent.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent("It is private.");
    expect(onFound).not.toHaveBeenCalled();
    type("github.com/a/c");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
