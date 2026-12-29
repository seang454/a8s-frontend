import { explainAppProblem, resolveAppStatus, type AppRuntimeState } from "@/lib/app-runtime";
import { isValidProjectName, toProjectName } from "@/lib/project-name";

const now = Date.parse("2026-12-30T10:00:00Z");
const justNow = "2026-12-30T09:55:00Z";
const longAgo = "2026-12-29T10:00:00Z";
const t = (text: string, values?: Array<string | number>) => text.replace(/\{(\d)\}/g, (_, index) => String(values?.[Number(index)]));

describe("the status of a deployed app", () => {
  it.each<[string, AppRuntimeState | undefined, string, string]>([
    ["DEPLOYED", "RUNNING", longAgo, "DEPLOYED"],
    ["DEPLOYED", "CRASHING", longAgo, "CRASHING"],
    ["DEPLOYED", "UPDATE_FAILING", longAgo, "DEPLOYED"],
    ["DEPLOYED", "STARTING", justNow, "STARTING"],
    ["DEPLOYED", "NONE", justNow, "STARTING"],
    ["DEPLOYED", "NONE", longAgo, "NOT_RUNNING"],
    ["DEPLOYED", "UNKNOWN", longAgo, "DEPLOYED"],
    ["DEPLOYED", undefined, longAgo, "DEPLOYED"],
    ["DEPLOYING", "CRASHING", longAgo, "DEPLOYING"],
    ["FAILED", "RUNNING", longAgo, "FAILED"],
  ])("%s with %s is %s", (status, state, updatedAt, expected) => {
    expect(resolveAppStatus(status, state, updatedAt, now)).toBe(expected);
  });

  it("explains the problem", () => {
    expect(explainAppProblem({ reason: "OOMKilled", exitCode: 137, restarts: 2 }, t)).toContain("memory");
    expect(explainAppProblem({ reason: "CrashLoopBackOff", exitCode: 3, restarts: 4 }, t)).toBe("It stops by itself with exit code 3. Restarts so far: 4.");
    expect(explainAppProblem({ reason: "", exitCode: null, restarts: 3 }, t)).toBe("It stops shortly after it starts.");
  });
});

describe("project names", () => {
  it.each(["shop", "my-shop-2", "a", "abcdefghijklmnopqrstuvwxyz-12345"])("accepts %s", (name) => {
    expect(isValidProjectName(name)).toBe(true);
  });
  it.each(["", "Python Flask", "Shop", "2shop", "-shop", "shop-", "my--shop", "my_shop", "abcdefghijklmnopqrstuvwxyz-123456", "shop\n"])("refuses %j", (name) => {
    expect(isValidProjectName(name)).toBe(false);
  });
  it.each([
    ["fastapi-nextjs-AIMovieStudiov2-testing", "fastapi-nextjs-aimoviestudiov2-t"],
    ["nextjs_add_to_cart_hw", "nextjs-add-to-cart-hw"],
    ["Python Flask", "python-flask"],
    ["2048", "my-app"],
    ["next.js", "next-js"],
    ["កម្មវិធី", "my-app"],
  ])("makes %s usable", (text, name) => {
    expect(toProjectName(text)).toBe(name);
    expect(isValidProjectName(toProjectName(text))).toBe(true);
  });
});
