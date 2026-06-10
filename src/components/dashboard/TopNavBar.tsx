"use client";

import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { NotificationBellDropdown } from "@/components/dashboard/NotificationBellDropdown";

export function TopNavBar({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 w-full">
      <WorkspacePageHeader title={title} description={description} />
      <div className="mt-5">
        <NotificationBellDropdown />
      </div>
    </div>
  );
}
