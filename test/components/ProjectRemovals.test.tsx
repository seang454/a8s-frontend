import { act, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { ProjectRemovals } from "@/components/dashboard/ProjectRemovals";
import { toast } from "sonner";

jest.mock("sonner", () => ({ toast: { success: jest.fn() } }));
jest.mock("@/hooks/useDashboardI18n", () => {
  const t = (text: string, values?: string[]) => (text ?? "").replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "");
  return { useDashboardI18n: () => ({ t }) };
});

let answer: { ok: boolean; body: unknown };
beforeEach(() => {
  jest.useFakeTimers();
  global.fetch = jest.fn(async () => ({ ok: answer.ok, json: async () => answer.body })) as unknown as typeof fetch;
});
afterEach(() => jest.useRealTimers());

const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const show = async () => {
  render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><ProjectRemovals /></SWRConfig>);
  await wait(10);
};

it("shows a deleted project until its app is really gone", async () => {
  answer = { ok: true, body: [{ projectId: "1", projectName: "shop", state: "REMOVING", message: null }] };
  await show();
  expect(screen.getByText("Removing shop…")).toBeInTheDocument();
  expect(toast.success).not.toHaveBeenCalled();

  answer = { ok: false, body: { message: "down" } };
  await wait(5_100);
  expect(screen.getByText("Removing shop…")).toBeInTheDocument();

  answer = { ok: true, body: [] };
  await wait(5_100);
  expect(screen.queryByRole("list")).toBeNull();
  expect(toast.success).toHaveBeenCalledWith("shop is gone from the cluster.");
});

it("says why a project is still there", async () => {
  answer = { ok: true, body: [{ projectId: "1", projectName: "shop", state: "FAILED", message: "The app still runs." }] };
  await show();
  expect(screen.getByText("shop is not removed yet")).toBeInTheDocument();
  expect(screen.getByText("The app still runs.")).toBeInTheDocument();
});

it("stays quiet when nothing is being removed", async () => {
  answer = { ok: true, body: [] };
  await show();
  await wait(20_000);
  expect(screen.queryByRole("list")).toBeNull();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
