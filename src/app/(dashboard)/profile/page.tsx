import { ProfilePageContent } from "@/components/profile/ProfilePageContent";
import { requireSession } from "@/lib/auth-session";

export default async function ProfilePage() {
  await requireSession("/profile");

  return <ProfilePageContent />;
}
