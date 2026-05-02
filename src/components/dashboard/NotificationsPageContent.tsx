"use client";

import { useEffect, useMemo, useState } from "react";
import { deploymentRows } from "@/data/deployments/deployment-data";
import type {
  NotificationFeedEntry,
  NotificationPreferenceState,
} from "@/components/dashboard/workspace-pages/NotificationsSections";
import {
  NotificationActivityFeed,
  NotificationPreferencesCard,
} from "@/components/dashboard/workspace-pages/NotificationsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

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
    const timeoutId = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<NotificationPreferenceState>;
          setPreferences({ ...defaultPreferences, ...parsed });
        }
      } catch {
        // ignore malformed local preference state
      }
      setHydrated(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [hydrated, preferences]);

  const notificationFeed = useMemo<NotificationFeedEntry[]>(() => {
    return deploymentRows.slice(0, 6).map((row) => ({
      id: row.id,
      title:
        row.status === "failed"
          ? `${row.projectName} needs attention`
          : `${row.projectName} deployment updated`,
      body:
        row.status === "failed"
          ? `The ${row.environment.toLowerCase()} rollout on ${row.branch} reported a failed deployment.`
          : `${row.environment} deployment for ${row.branch} is now ${row.status}.`,
      tone: row.status === "failed" ? "alert" : "success",
      when: `${row.createdAt} · ${row.trigger}`,
    }));
  }, []);

  function handleTogglePreference(
    key: keyof NotificationPreferenceState,
    value: boolean,
  ) {
    setPreferences((current) => ({
      ...current,
      [key]: value,
    }));
  }

  return (
    <section className="grid gap-6 w-full">
      <WorkspacePageHeader
        title="Notification Center"
        description="Choose what should interrupt you, and review recent platform events in one place."
      />

      <div
        className="grid gap-5"
        style={{
          gridTemplateColumns: "minmax(300px, 420px) minmax(0, 1fr)",
        }}
      >
        <NotificationPreferencesCard
          preferences={preferences}
          onToggle={handleTogglePreference}
        />
        <NotificationActivityFeed entries={notificationFeed} />
      </div>
    </section>
  );
}
