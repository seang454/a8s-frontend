import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { MonolithRollbackConfirmModal } from "@/components/projects/LiveProjectDetail/MonolithRollbackConfirmModal";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";

jest.mock("@/hooks/useDashboardI18n", () => ({
  useDashboardI18n: () => ({
    t: (text: string, values?: unknown[]) => text.replace(/\{(\d+)\}/g, (_, index) => String(values?.[Number(index)])),
  }),
}));

type Release = ComponentProps<typeof ReleaseRow>["release"];

function release(values: object): Release {
  return { id: "r12", projectId: "p1", appName: "shop", buildNumber: 12, status: "DEPLOYED", createdAt: "2026-12-29T10:00:00Z", ...values } as Release;
}

function showRow(values: object, onRollback = jest.fn()) {
  render(<ReleaseRow release={release(values)} currentReleaseId="r31" onlineBuild={29} rollbackReleaseId={null} onRollback={onRollback} />);
  return onRollback;
}

describe("going back to an earlier version", () => {
  it("offers every earlier version that worked", () => {
    const onRollback = showRow({});
    fireEvent.click(screen.getByRole("button", { name: "Rollback" }));
    expect(onRollback).toHaveBeenCalledWith(expect.objectContaining({ id: "r12" }));
  });

  it.each(["FAILED", "BUILDING", "CANCELED"])("does not offer a version that is %s", (status) => {
    showRow({ status });
    expect(screen.queryByRole("button", { name: "Rollback" })).toBeNull();
  });

  it("does not offer the build that is online because of a rollback", () => {
    showRow({ id: "r29", buildNumber: 29 });
    expect(screen.getByRole("button", { name: "Rollback" })).toBeDisabled();
  });

  it("says which build a rollback put online", () => {
    showRow({ id: "r20", buildNumber: 20, rollbackTo: 12 });
    expect(screen.getByText("Back to build #12")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rollback" })).toBeEnabled();
  });

  it("asks before it starts", () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const target = release({ buildNumber: 20, rollbackTo: 12 });
    const { rerender } = render(
      <MonolithRollbackConfirmModal release={target} projectName="shop" loading={false} onCancel={onCancel} onConfirm={onConfirm} />,
    );
    expect(screen.getByRole("dialog", { name: "Go back to build #12?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Rollback" }));
    expect(onConfirm).toHaveBeenCalledWith(target);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
    rerender(<MonolithRollbackConfirmModal release={target} projectName="shop" loading onCancel={onCancel} onConfirm={onConfirm} />);
    expect(screen.getByRole("button", { name: "Rollback" })).toBeDisabled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
