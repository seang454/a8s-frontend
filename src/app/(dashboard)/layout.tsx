import type { ReactNode } from "react";
import { DashboardOnboardingConsoleLogger } from "@/components/dashboard/DashboardOnboardingConsoleLogger";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { findFreshestProviderAccountId } from "@/lib/auth";
import { requireSession } from "@/lib/auth-session";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const session = await requireSession("/dashboard");
  const keycloakUserId = await findFreshestProviderAccountId(
    session.user.id,
    "keycloak",
  );

  return (
    <DashboardShell
      user={{
        id: session.user.id,
        name: session.user.name || session.user.email?.split("@")[0] || "A8S User",
        email: session.user.email || "Signed in user",
        subtitle: "Authenticated User",
        image: session.user.image,
      }}
    >
      <DashboardOnboardingConsoleLogger
        keycloakUserId={keycloakUserId}
      />
      {children}
    </DashboardShell>
  );
}
