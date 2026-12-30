import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { WebhookSettingsCard } from "@/components/projects/LiveProjectDetail/WebhookSettingsCard";
import {
  configureLiveMicroserviceWebhook,
  configureLiveMonolithWebhook,
} from "@/lib/live-project-client";
import type { LiveMonolithWebhookRecord } from "@/types/live-project";

jest.mock("@/lib/live-project-client", () => ({
  configureLiveMicroserviceWebhook: jest.fn(async () => ({ ok: true })),
  configureLiveMonolithWebhook: jest.fn(async () => ({ ok: true })),
}));
jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({ t: (text: string) => text }),
}));

const webhook = {
  repoProvider: "GITHUB",
  branch: "main",
  autoDeployEnabled: false,
  autoDeployTrigger: "BRANCH",
  releaseTriggerMode: "BOTH",
  webhookConfigured: false,
  webhook: { url: "https://app.example.test/api/v1/webhooks/git/1", secret: "whsec_1", events: "push" },
} as LiveMonolithWebhookRecord;

const show = (kind: "monolith" | "microservices", record: Partial<LiveMonolithWebhookRecord> = {}) =>
  render(
    <WebhookSettingsCard
      kind={kind}
      projectId="1"
      projectName="shop"
      webhook={{ ...webhook, ...record }}
      autoDeployEnabled={false}
      autoDeployBranch="main"
      onRefresh={() => undefined}
    />,
  );

beforeEach(() => jest.clearAllMocks());

describe("webhook page", () => {
  it.each(["monolith", "microservices"] as const)("looks the same for %s", (kind) => {
    show(kind);
    for (const title of ["Webhook Status", "Trigger Strategy", "Required Events", "Endpoint Credentials"]) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
  });

  it("saves a monolith at its own address and switches it on the first time", async () => {
    show("monolith");
    fireEvent.click(screen.getByRole("button", { name: "Enable Branch Webhook" }));
    await waitFor(() => expect(configureLiveMonolithWebhook).toHaveBeenCalledTimes(1));
    expect(configureLiveMonolithWebhook).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ branch: "main", autoDeployEnabled: true, autoDeployTrigger: "BRANCH" }),
    );
    expect(configureLiveMicroserviceWebhook).not.toHaveBeenCalled();
  });

  it("says what the last push did", () => {
    const { unmount } = show("monolith", { lastDeliveryStatus: "triggered (main)" });
    expect(screen.getByRole("status")).toHaveTextContent("The last push started a build. main");
    unmount();
    const second = show("monolith", { lastDeliveryStatus: "failed (Jenkins is off.)" });
    expect(screen.getByRole("status")).toHaveTextContent("The last push could not start a build. Jenkins is off.");
    second.unmount();
    show("monolith");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps a paused monolith paused", () => {
    show("monolith", { webhookConfigured: true });
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.getByText("Configured (Paused)")).toBeInTheDocument();
  });
});
