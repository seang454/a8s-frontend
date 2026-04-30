import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
import { requireSession } from "@/lib/auth-session";

const ProfilePageContent = dynamic(
  () =>
    import("@/components/profile/ProfilePageContent").then(
      (mod) => mod.ProfilePageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="profile"
        description="Preparing your profile workspace."
      />
    ),
  },
);

export default async function ProfilePage() {
  await requireSession("/profile");

  return <ProfilePageContent />;
}
