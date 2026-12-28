/** @jest-environment node */
import { POST } from "@/app/api/projects/live/[projectId]/environment/import/route";

jest.mock("next/headers", () => ({ headers: async () => new Headers() }));
jest.mock("@/lib/live-project-route", () => ({
  resolveBackendUserSession: async () => ({ ok: true, data: { keycloakAccessToken: "t" } }),
  parseBackendPayload: (response: Response) => response.json(),
  extractBackendErrorMessage: (payload: { message: string }) => payload.message,
}));

const projectId = "3041462b-0000-4000-8000-000000000000";
const upload = (content: string) => {
  const body = new FormData();
  body.set("file", new File([content], ".env.local"));
  return POST(new Request("https://a8s.test/x", { method: "POST", body }), {
    params: Promise.resolve({ projectId }),
  });
};

it("adds the settings of a .env file to the saved ones", async () => {
  const saved = [
    { name: "KEEP", value: "1", secret: false },
    { name: "API", value: "old", secret: false },
  ];
  const backend = jest.fn(async (_url: string, init?: RequestInit) =>
    Response.json(init?.method === "PUT" ? JSON.parse(String(init.body)) : { envVars: saved }),
  );
  global.fetch = backend as unknown as typeof fetch;

  const response = await upload("\uFEFFNEXT_PUBLIC_URL=https://a.test/\r\nAPI=new\r\n");

  expect((await response.json()).envVars).toEqual(
    expect.arrayContaining([
      saved[0],
      { name: "API", value: "new", secret: true },
      { name: "NEXT_PUBLIC_URL", value: "https://a.test/", secret: false },
    ]),
  );
  expect(backend.mock.calls.map((call) => call[1]?.method ?? "GET")).toEqual(["GET", "PUT"]);
});

it("refuses a file without settings and changes nothing", async () => {
  global.fetch = jest.fn();
  expect((await upload("hello")).status).toBe(400);
  expect(global.fetch).not.toHaveBeenCalled();
});
