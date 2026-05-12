"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNotifications } from "@/hooks/use-notifications";
import { authClient } from "@/lib/auth-client";
import type { 
  NotificationFeedEntry, 
  NotificationPreferenceState 
} from "@/components/dashboard/workspace-pages/NotificationsSections";

type NotificationContextType = {
  notifications: NotificationFeedEntry[];
  preferences: NotificationPreferenceState;
  updatePreference: (key: keyof NotificationPreferenceState, value: boolean) => Promise<void>;
};

const defaultPreferences: NotificationPreferenceState = {
  buildFailures: true,
  rolloutReady: true,
  vulnerabilityFindings: true,
  weeklyDigest: false,
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<NotificationPreferenceState>(defaultPreferences);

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
        console.error("Failed to load preferences in provider", err);
      }
    }
    loadPreferences();
  }, []);

  const { notifications } = useNotifications(preferences);

  const updatePreference = async (key: keyof NotificationPreferenceState, value: boolean) => {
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
      console.error("Failed to save preference in provider", err);
    }
  };

  return (
    <NotificationContext.Provider value={{ 
      notifications: notifications as NotificationFeedEntry[], 
      preferences, 
      updatePreference 
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationCenter() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error("useNotificationCenter must be used within a NotificationProvider");
  }
  return context;
}
