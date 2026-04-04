import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requireSession } from "@/lib/auth-session";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const session = await requireSession("/dashboard");

  return (
    <DashboardShell
      user={{
        name: session.user.name || session.user.email?.split("@")[0] || "A8S User",
        email: session.user.email || "Signed in user",
        subtitle: "Authenticated User",
        image: session.user.image,
      }}
    >
      {children}
    </DashboardShell>
  );
}
