import { UpgradePageContent } from "@/components/upgrade/UpgradePageContent";

export const metadata = {
  title: "Upgrade Workspace | A8S Platform",
  description: "Upgrade your workspace limits and features.",
};

export default function UpgradePage() {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-(--dashboard-bg)">
      <UpgradePageContent />
    </div>
  );
}
