import type { ReactNode } from "react";
import { requireSession } from "@/lib/auth-session";

export default async function UpgradeLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  // Ensure the user is authenticated before viewing the upgrade page
  await requireSession("/upgrade");

  return (
    <div className="dashboard-theme min-h-screen bg-(--dashboard-page) text-(--dashboard-text)">
      {children}
    </div>
  );
}
