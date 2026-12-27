import { act, fireEvent, render, screen } from "@testing-library/react";
import { MicroserviceProjectLogsSection } from "@/components/projects/workspace/MicroserviceProjectLogsSection";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) =>
      text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

const pod = (name: string) => ({ name, phase: "Running", podIP: null, nodeName: "worker-1" });

jest.mock("@/lib/live-project-client", () => ({
  fetchLiveMicroserviceProjectRuntimePods: jest.fn(async () => ({
    ok: true,
    data: {
      services: [{ serviceId: "svc-1", serviceName: "api", pods: [pod("api-one"), pod("api-two")] }],
    },
  })),
}));

const project = {
  id: "project-1",
  name: "shop",
  status: "DEPLOYED",
  workspaceNamespace: "ns",
  updatedAt: "2026-01-01T00:00:00Z",
  services: [{ id: "svc-1", name: "api", dependsOn: [] }],
} as unknown as Parameters<typeof MicroserviceProjectLogsSection>[0]["microserviceProject"];

let requests: URLSearchParams[] = [];
const last = () => requests[requests.length - 1];

async function choose(label: string, option: string) {
  const trigger = screen.getByRole("combobox", { name: label });
  await act(async () => {
    fireEvent.keyDown(trigger, { key: "Enter" });
  });
  const item = await screen.findByRole("option", { name: option });
  await act(async () => {
    item.focus();
    fireEvent.keyDown(item, { key: "Enter" });
  });
}

describe("MicroserviceProjectLogsSection dropdowns", () => {
  beforeAll(() => {
    // Radix Select uses these; jsdom does not have them.
    Element.prototype.scrollIntoView = jest.fn();
    Element.prototype.hasPointerCapture = jest.fn(() => false);
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(async () => {
    requests = [];
    global.fetch = jest.fn(async (url: string) => {
      requests.push(new URL(url, "http://localhost").searchParams);
      return {
        ok: true,
        status: 200,
        json: async () => ({ connected: true, logs: "ready", containers: ["app", "sidecar"] }),
      };
    }) as unknown as typeof fetch;
    await act(async () => {
      render(<MicroserviceProjectLogsSection microserviceProject={project} />);
    });
    await screen.findByRole("combobox", { name: "Container" });
  });

  it("asks for the number of lines picked", async () => {
    expect(last().get("tailLines")).toBe("200");
    await choose("Tail lines", "Last 500 lines");
    expect(last().get("tailLines")).toBe("500");
  });

  it("asks for the pod picked", async () => {
    expect(last().get("podName")).toBe("api-one");
    await choose("Pod", "api-two (Running)");
    expect(last().get("podName")).toBe("api-two");
  });

  it("sends a container only when one is picked", async () => {
    expect(last().has("container")).toBe(false);
    await choose("Container", "sidecar");
    expect(last().get("container")).toBe("sidecar");
    await choose("Container", "Default container");
    expect(last().has("container")).toBe(false);
  });
});
