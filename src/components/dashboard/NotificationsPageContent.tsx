"use client";

import { useEffect, useMemo, useState } from "react";
import { deploymentRows } from "@/data/deployments/deployment-data";
import type {
  NotificationFeedEntry,
  NotificationPreferenceState,
} from "@/components/dashboard/workspace-pages/NotificationsSections";
import { NotificationActivityFeed, NotificationPreferencesCard } from "@/components/dashboard/workspace-pages/NotificationsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useNotifications } from "@/hooks/use-notifications";
import { authClient } from "@/lib/auth-client";

const STORAGE_KEY = "a8s:notification-preferences:v1";

const defaultPreferences: NotificationPreferenceState = {
  buildFailures: true,
  rolloutReady: true,
  vulnerabilityFindings: true,
  weeklyDigest: false,
};

export function NotificationsPageContent() {
  const [preferences, setPreferences] = useState<NotificationPreferenceState>(
    defaultPreferences,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    async function loadPreferences() {
      const { data: session } = await authClient.getSession();
      if (!session) return;

      try {
        const res = await fetch(`/api/notifications/preferences/${session.user.id}`);
        if (res.ok) {
          const data = await res.json();
          setPreferences(data);
        }
      } catch (err) {
        console.error("Failed to load preferences", err);
      }
      setHydrated(true);
    }
    loadPreferences();
  }, []);

  async function handleTogglePreference(
    key: keyof NotificationPreferenceState,
    value: boolean,
  ) {
    const next = { ...preferences, [key]: value };
    setPreferences(next);

    const { data: session } = await authClient.getSession();
    if (!session) return;

    try {
      await fetch(`/api/notifications/preferences/${session.user.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
    } catch (err) {
      console.error("Failed to save preference", err);
    }
  }

  const { notifications: liveNotifications } = useNotifications(preferences);

  const notificationFeed = useMemo<NotificationFeedEntry[]>(() => {
    return liveNotifications as NotificationFeedEntry[];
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
          onToggle={handleTogglePreference}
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
