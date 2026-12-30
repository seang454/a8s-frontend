import { act, fireEvent, render, screen } from "@testing-library/react";
import { DatabaseBackupSettingsPanel } from "@/components/projects/DatabaseBackupSettingsPanel";
import { updateDatabaseDeploymentBackupSettings } from "@/lib/database-deployment-client";

jest.mock("@/hooks/useDashboardI18n", () => {
  const t = (text: string, values?: string[]) => (text ?? "").replace(/\{(\d)\}/g, (_, i) => values?.[Number(i)] ?? "");
  return { useDashboardI18n: () => ({ t }) };
});
const mockSettings = { deploymentId: "d1", enabled: false, schedule: null, retentionPolicy: "5", scheduleStartAt: null, recentBackups: [] };
jest.mock("@/hooks/useAppDispatch", () => {
  const dispatch = jest.fn(async () => ({ ok: true, data: mockSettings }));
  return { useAppDispatch: () => dispatch };
});
jest.mock("@/hooks/useAppSelector", () => ({
  useAppSelector: (read: (state: unknown) => unknown) =>
    read({ databaseBackups: { settingsByDeploymentId: { d1: mockSettings }, loadingById: {} } }),
}));
jest.mock("@/lib/database-deployment-client", () => ({
  ...jest.requireActual("@/lib/database-deployment-client"),
  updateDatabaseDeploymentBackupSettings: jest.fn(async (_id: string, input: { enabled: boolean; schedule: string }) => ({
    ok: true,
    data: { ...mockSettings, enabled: input.enabled, schedule: input.schedule },
  })),
}));

it("saves a real schedule when the switch is turned on, and stays on", async () => {
  await act(async () => void render(<DatabaseBackupSettingsPanel deploymentId="d1" />));
  const onOff = () => screen.getByRole("switch", { name: "Scheduled backups" });
  expect(onOff()).not.toBeChecked();
  expect(screen.getByText(/make a backup yourself/)).toBeInTheDocument();

  await act(async () => void fireEvent.click(onOff()));
  fireEvent.change(screen.getByLabelText("Time of the backup"), { target: { value: "15:45" } });
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: /Save/ })));
  const saved = (updateDatabaseDeploymentBackupSettings as jest.Mock).mock.calls[0][1];
  expect(saved).toMatchObject({ enabled: true, schedule: "45 15 */1 * *" });
  expect(onOff()).toBeChecked();
  expect(screen.getByLabelText("Time of the backup")).toHaveValue("15:45");

  await act(async () => void fireEvent.click(onOff()));
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: /Save/ })));
  expect((updateDatabaseDeploymentBackupSettings as jest.Mock).mock.calls[1][1]).toMatchObject({ enabled: false, schedule: "" });
});
