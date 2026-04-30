import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
import { requireSession } from "@/lib/auth-session";

const SettingsPageContent = dynamic(
  () =>
    import("@/components/settings/SettingsPageContent").then(
      (mod) => mod.SettingsPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="settings"
        description="Preparing your settings workspace."
      />
    ),
  },
);

export default async function SettingsPage() {
  const session = await requireSession("/settings");

  return (
    <SettingsPageContent
      initialAlertConfig={{
        userId: session.user.id || "current-user",
        emailAddress: session.user.email || "",
        telegramChatId: "",
        emailEnabled: Boolean(session.user.email),
        telegramEnabled: false,
      }}
      projectOptions={[]}
    />
  );
}
