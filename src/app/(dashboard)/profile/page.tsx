import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { requireSession } from "@/lib/auth-session";

const ProfilePageContent = dynamic(
  () =>
    import("@/components/profile/ProfilePageContent").then(
      (mod) => mod.ProfilePageContent,
    ),
  {
    loading: () => (
      <RouteLoader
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
