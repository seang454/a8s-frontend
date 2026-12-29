import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { OverviewTab } from "@/components/projects/workspace/security-report/tabs/OverviewTab";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) =>
      text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

type Props = ComponentProps<typeof OverviewTab>;
const overview = {
  configured: true,
  hasData: true,
  grade: "A",
  activeEngagements: 1,
  summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0, slaBreached: 0 },
  last7Days: { opened: 0, closed: 0, riskAccepted: 0 },
  monthlyTrend: [],
  services: [],
} as unknown as Props["overview"];

function show(addonState: Record<string, unknown>, onRequestAddon = jest.fn()) {
  const posture = {
    addonState,
    signedImages: { configured: false, signedCount: 0, totalServices: 0, services: {} },
    policyCompliance: { configured: Boolean(addonState.clientVisible), enforcementMode: "Audit", passCount: 7, failCount: 0, warnCount: 1 },
  } as unknown as Props["posture"];
  const props = {
    overview,
    posture,
    availableClusters: [{ id: "c1", name: "k8s-prod-cluster", clusterType: "BYOK" }],
    selectedClusterId: "c1",
    onSelectClusterId: jest.fn(),
    onRequestAddon,
    onSelectSeverity: jest.fn(),
    onSelectService: jest.fn(),
    onSelectSlaBreached: jest.fn(),
  } as unknown as Props;
  render(<OverviewTab {...props} />);
  return onRequestAddon;
}

describe("security of a cluster", () => {
  it("shows the results once an admin enabled them, and nothing to request", () => {
    show({ status: "ACTIVE", clientVisible: true });
    expect(screen.getByText("Mode: Audit")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Request/ })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Select cluster" })).toBeInTheDocument();
  });

  it("does not let a declined request be repeated within a day", () => {
    const request = show({
      status: "DECLINED",
      clientVisible: false,
      declinedReason: "Not now",
      requestAgainAt: "2026-12-30T10:00:00Z",
    });
    expect(screen.getByText(/You can ask again after/)).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Request Again" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(request).not.toHaveBeenCalled();
  });

  it("lets the user ask again after that", () => {
    const request = show({ status: "DECLINED", clientVisible: false, declinedReason: "Not now", requestAgainAt: "" });
    fireEvent.click(screen.getByRole("button", { name: "Request Again" }));
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("offers no button while a request is open", () => {
    show({ status: "REQUESTED", clientVisible: false });
    expect(screen.queryByRole("button", { name: /Request/ })).not.toBeInTheDocument();
  });
});
