/** @jest-environment node */
import { POST } from "@/app/api/projects/monolithic/route";

jest.mock("@/lib/api-security", () => ({
  requireBackendApiSession: async () => ({ ok: true, data: {} }),
  backendAuthorizationHeaders: (_session: unknown, headers: Record<string, string>) => headers,
}));

it("sends the settings of an uploaded .env file, and lets typed ones win", async () => {
  const backend = jest.fn().mockResolvedValue(Response.json({ projectId: "p" }));
  global.fetch = backend as unknown as typeof fetch;

  await POST(
    new Request("https://a8s.test/api/projects/monolithic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        architectureType: "monolithic",
        projectName: "shop",
        repoUrl: "https://github.com/x/shop",
        branch: "main",
        envFileContent:
          '# comment\nNEXT_PUBLIC_API="https://file.test/"\nDB_PASSWORD="a#b=c"\nMODE=file\nEMPTY=\n',
        envVars: [{ name: "MODE", value: "typed", secret: false }],
      }),
    }),
  );

  const { envVars } = JSON.parse(backend.mock.calls[0][1].body);
  expect(envVars).toHaveLength(4);
  expect(envVars).toEqual(expect.arrayContaining([
    { name: "NEXT_PUBLIC_API", value: "https://file.test/", secret: false },
    { name: "DB_PASSWORD", value: "a#b=c", secret: true },
    { name: "EMPTY", value: "", secret: false },
    { name: "MODE", value: "typed", secret: false },
  ]));
});
