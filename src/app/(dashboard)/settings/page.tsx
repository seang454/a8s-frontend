import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { requireSession } from "@/lib/auth-session";

const SettingsPageContent = dynamic(
  () =>
    import("@/components/settings/SettingsPageContent").then(
      (mod) => mod.SettingsPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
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
