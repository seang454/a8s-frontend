import { SettingsPageContent } from "@/components/settings/SettingsPageContent";
import { requireSession } from "@/lib/auth-session";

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
