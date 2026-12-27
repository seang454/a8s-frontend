import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ClusterEmailAlertsModal } from "@/components/clusters/ClusterEmailAlertsModal";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) =>
      text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

const target = { clusterName: "All Workspace Clusters", clusterMode: "WORKSPACE_DEFAULT" } as const;
const onClose = jest.fn();
let calls: { url: string; method: string; body: Record<string, unknown> | null }[] = [];

async function open(saved: Record<string, unknown> | null = null) {
  calls = [];
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    calls.push({
      url,
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
    return { ok: true, status: 200, json: async () => (init?.method ? {} : saved) };
  }) as unknown as typeof fetch;
  // Wait for the saved settings: the form is replaced once they load.
  await act(async () => {
    render(<ClusterEmailAlertsModal target={target} onClose={onClose} />);
  });
  return (await screen.findByLabelText("Recipient Email(s)")) as HTMLInputElement;
}

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
};
const writes = () => calls.filter((call) => call.method !== "GET");

describe("ClusterEmailAlertsModal", () => {
  beforeAll(() => {
    // Reduced motion: otherwise a closed dialog leaves a fading copy behind for the next test.
    window.matchMedia = jest.fn(() => ({ matches: true })) as unknown as typeof window.matchMedia;
    // Radix Select uses these; jsdom does not have them.
    Element.prototype.scrollIntoView = jest.fn();
    Element.prototype.hasPointerCapture = jest.fn(() => false);
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  it("explains a missing test address at the field and focuses it", async () => {
    const field = await open();
    await click("Send Test Email");
    expect(screen.getByRole("alert").textContent).toBe("Enter an email address to send the test to.");
    expect(document.activeElement).toBe(field);
    expect(writes()).toHaveLength(0);

    fireEvent.change(field, { target: { value: "a" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sends the test to the address typed in the box", async () => {
    const field = await open();
    fireEvent.change(field, { target: { value: "ops@example.com" } });
    await click("Send Test Email");
    expect(writes()).toEqual([
      expect.objectContaining({
        url: "/api/notifications/cluster-alerts/test-email",
        method: "POST",
        body: expect.objectContaining({ toEmail: "ops@example.com" }),
      }),
    ]);
  });

  it("does not silently drop a mistyped address on save", async () => {
    const field = await open({ emailEnabled: true, recipientEmails: ["ops@example.com"] });
    fireEvent.change(field, { target: { value: "second@example" } });
    await click("Save Alert Settings");
    expect(screen.getByRole("alert").textContent).toBe("Please enter a valid email address.");
    expect(writes()).toHaveLength(0);
  });

  it("saves the cooldown picked in the dropdown as a number", async () => {
    await open({ emailEnabled: true, recipientEmails: ["ops@example.com"] });
    const trigger = screen.getByLabelText("Anti-Spam Cooldown");
    expect(trigger.textContent).toContain("15 minutes (Recommended)");
    fireEvent.keyDown(trigger, { key: "Enter" });
    const option = await screen.findByRole("option", { name: "30 minutes" });
    expect(screen.getAllByRole("option")).toHaveLength(4);
    act(() => option.focus());
    fireEvent.keyDown(option, { key: "Enter" });
    await waitFor(() => expect(trigger.textContent).toContain("30 minutes"));
    await click("Save Alert Settings");
    expect(writes()[0].body).toEqual(expect.objectContaining({ cooldownMinutes: 30 }));
  });

  it("still shows a saved cooldown that is not one of the choices", async () => {
    await open({ emailEnabled: true, recipientEmails: [], cooldownMinutes: 45 });
    expect(screen.getByLabelText("Anti-Spam Cooldown").textContent).toContain("45 minutes");
  });
});
