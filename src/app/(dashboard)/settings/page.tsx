import { SettingsPageContent } from "@/components/settings/SettingsPageContent";
import { requireSession } from "@/lib/auth-session";

export default async function SettingsPage() {
  await requireSession("/settings");

  return <SettingsPageContent />;
}
