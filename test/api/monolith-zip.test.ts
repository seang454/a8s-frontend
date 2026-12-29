/** @jest-environment node */
import { MAX_ZIP_BYTES } from "@/lib/monolith-zip-limits";
import { POST } from "@/app/api/projects/monolithic/route";

jest.mock("@/lib/api-security", () => ({
  requireBackendApiSession: async () => ({ ok: true, data: { backendUserId: "u1" } }),
  backendAuthorizationHeaders: (_: unknown, extra: object) => extra,
}));

function send(size: number, fields: Record<string, string> = {}) {
  const form = new FormData();
  form.set("sourceType", "ZIP_FILE");
  form.set("projectName", "shop");
  form.set("zipFile", new File([new Uint8Array(size)], "shop.zip"));
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return POST(new Request("http://localhost/api/projects/monolithic", { method: "POST", body: form }));
}

describe("deploying a ZIP file", () => {
  it("sends the file and its settings in two parts", async () => {
    const backend = jest.spyOn(global, "fetch").mockResolvedValue(Response.json({ name: "shop" }, { status: 202 }));
    const response = await send(100, {
      rootDirectory: "web",
      targetClusterId: "c1",
      enableTrivyScan: "false",
      envVars: JSON.stringify([{ name: "A", value: "1" }]),
    });
    expect(response.status).toBe(202);

    const [url, init] = backend.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v1\/projects\/monolithic\/deploy-zip$/);
    const form = init!.body as FormData;
    expect([...form.keys()]).toEqual(["request", "zipFile"]);
    expect((form.get("zipFile") as File).size).toBe(100);
    const request = form.get("request") as File;
    expect(request.type).toContain("application/json");
    expect(JSON.parse(await request.text())).toMatchObject({
      projectName: "shop", rootDirectory: "web", targetClusterId: "c1", enableTrivyScan: false, enableSonarQubeScan: true,
      envVars: [{ name: "A", value: "1", secret: false }],
    });
    backend.mockRestore();
  });

  it("refuses a file that is too large before sending it on", async () => {
    const backend = jest.spyOn(global, "fetch");
    const response = await send(MAX_ZIP_BYTES + 1);
    expect(response.status).toBe(413);
    expect((await response.json()).message).toContain("node_modules");
    expect(backend).not.toHaveBeenCalled();
    backend.mockRestore();
  });
});
