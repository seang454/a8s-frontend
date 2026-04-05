import { ProfilePageContent } from "@/components/profile/ProfilePageContent";
import { requireSession } from "@/lib/auth-session";

function getNameParts(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);

  return {
    firstName: parts[0] || "A8S",
    lastName: parts.slice(1).join(" ") || "User",
  };
}

export default async function ProfilePage() {
  const session = await requireSession("/profile");
  const displayName = session.user.name?.trim() || session.user.email?.split("@")[0] || "A8S User";
  const email = session.user.email?.trim() || "No email available";
  const { firstName, lastName } = getNameParts(displayName);

  return (
    <ProfilePageContent
      initialProfile={{
        userId: session.user.id || "current-user",
        image: session.user.image,
        personal: {
          firstName,
          lastName,
          displayName,
          email,
          jobTitle: "Senior DevOps Engineer",
          department: "Autonomous Platform",
          bio: "Designing and shipping the A8S deployment experience with Keycloak identity, Better Auth sessions, and a cleaner operator workflow across projects and deployments.",
        },
        locale: {
          city: "Phnom Penh",
          country: "Cambodia",
          timezone: "Asia/Phnom Penh (UTC+7)",
          language: "English",
          dateFormat: "DD/MM/YYYY",
        },
      }}
    />
  );
}
