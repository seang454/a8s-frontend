import type { ReactNode } from "react";
import { DashboardOnboardingConsoleLogger } from "@/components/dashboard/DashboardOnboardingConsoleLogger";
import { KeycloakSessionKeepalive } from "@/components/dashboard/KeycloakSessionKeepalive";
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
        name: session.user.name || session.user.email?.split("@")[0] || "",
        email: session.user.email || "",
        subtitle: "",
        image: session.user.image,
      }}
    >
      <KeycloakSessionKeepalive />
      <DashboardOnboardingConsoleLogger
        keycloakUserId={keycloakUserId}
      />
      {children}
    </DashboardShell>
  );
}
