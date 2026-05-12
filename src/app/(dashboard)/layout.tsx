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
        id: session.user.id,
        name: session.user.name || session.user.email?.split("@")[0] || "",
        email: session.user.email || "",
        subtitle: "",
        image: session.user.image,
      }}
    >
      {children}
    </DashboardShell>
  );
}
