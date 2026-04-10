import { ProfilePageContent } from "@/components/profile/ProfilePageContent";
import { requireSession } from "@/lib/auth-session";
import type { ProfileSnapshot } from "@/types/profile";

export default async function ProfilePage() {
  await requireSession("/profile");
  const initialProfile: ProfileSnapshot = {
    userId: "",
    image: null,
    avatarVersion: null,
    createdAt: null,
    linkedProviders: [],
    personal: {
      firstName: "",
      lastName: "",
      displayName: "",
      email: "",
      jobTitle: "",
      department: "",
      bio: "",
    },
    locale: {
      city: "",
      country: "",
      timezone: "Asia/Phnom Penh",
      language: "English",
      dateFormat: "DD/MM/YYYY",
    },
  };

  return (
    <ProfilePageContent initialProfile={initialProfile} />
  );
}
