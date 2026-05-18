"use client";

import { useMemo } from "react";
import type {
  NotificationFeedEntry,
} from "@/components/dashboard/workspace-pages/NotificationsSections";
import { NotificationActivityFeed, NotificationPreferencesCard } from "@/components/dashboard/workspace-pages/NotificationsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

import { useNotificationCenter } from "@/components/providers/NotificationProvider";

export function NotificationsPageContent() {
  const { 
    notifications: liveNotifications, 
    preferences, 
    updatePreference 
  } = useNotificationCenter();

  const notificationFeed = useMemo<NotificationFeedEntry[]>(() => {
    return liveNotifications;
  }, [liveNotifications]);


  return (
    <section className="grid gap-5 w-full">
      <WorkspacePageHeader
        title="Notification Center"
        description="Choose what should interrupt you, and review recent platform events in one place."
      />

      <div
        className="grid gap-8 items-start"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 400px), 1fr))",
        }}
      >
        <NotificationPreferencesCard
          preferences={preferences}
          onToggle={updatePreference}
        />
        <div
          className="overflow-y-auto pr-4"
          style={{ 
            maxHeight: "calc(100vh - 300px)",
            scrollbarGutter: "stable"
          }}
        >
          <NotificationActivityFeed entries={notificationFeed} />
        </div>
      </div>
    </section>
  );
}
