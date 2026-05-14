"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import type { NotificationPreferenceState } from "@/components/dashboard/workspace-pages/NotificationsSections";

export type NotificationEvent = {
  id: string;
  title: string;
  body: string;
  tone: "alert" | "success" | "info";
  when: string;
  projectName?: string;
  trigger?: string;
};

type NotificationHistoryRecord = {
  id: string;
  title: string;
  body: string;
  tone: string;
  type: string;
  createdAt: string;
  data?: string;
};

type RawNotification = {
  type: string;
  id: string;
  title: string;
  body: string;
  tone: string;
  createdAt: string;
  data?: string;
};

export function useNotifications(preferences?: NotificationPreferenceState) {
  const [notifications, setNotifications] = useState<NotificationEvent[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  const connect = useCallback(async function connect() {
    try {
      const { data: session } = await authClient.getSession();
      if (!session) return;

      const isAllowedByPreferences = (type: string) => {
        if (!preferences) return true;
        switch (type) {
          case "DEPLOYMENT_FAILED":
            return preferences.buildFailures;
          case "DEPLOYMENT_READY":
            return preferences.rolloutReady;
          case "SCANNER_FINDINGS":
            return preferences.vulnerabilityFindings;
          default:
            return true;
        }
      };

      // Fetch history
      try {
        const historyRes = await fetch(`/api/notifications/history/${session.user.id}`);
        if (historyRes.ok) {
          const history = await historyRes.json();
          const mappedHistory = history
            .filter((n: RawNotification) => isAllowedByPreferences(n.type))
            .map((n: NotificationHistoryRecord) => ({
              id: n.id,
              title: n.type?.replace(/_/g, ' ') || n.title,
              body: n.body,
              tone: n.tone as "alert" | "success" | "info",
              when: new Date(n.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric' }),
              projectName: n.data ? JSON.parse(n.data).projectName : undefined,
              trigger: n.data ? JSON.parse(n.data).trigger : undefined,
            }));
          setNotifications(mappedHistory);
        }
      } catch (err) {
        console.error("Failed to fetch notification history", err);
      }

      const response = await fetch("/api/notifications/ws-token");
      if (!response.ok) {
        setIsConnected(false);
        setTimeout(() => connect(), 10000);
        return;
      }
      
      const { token, wsBaseUrl } = await response.json();
      const wsUrl = `${wsBaseUrl}/ws/notifications?token=${token}`;
      
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        setIsConnected(true);
        console.log("Notification WebSocket connected");
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const data = payload.data || {};
          
          if (!isAllowedByPreferences(payload.type)) {
            return;
          }

          const newNotification: NotificationEvent = {
            id: payload.id || Math.random().toString(36).substr(2, 9),
            title: payload.type?.replace(/_/g, ' ') || "Notification",
            body: payload.message || "",
            tone: data.tone || "info",
            when: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric' }) + " · " + (data.trigger || "System"),
            projectName: data.projectName,
            trigger: data.trigger,
          };

          setNotifications((prev) => [newNotification, ...prev]);

          if (newNotification.tone === "alert") {
            toast.error(newNotification.body || newNotification.title);
          } else {
            toast.success(newNotification.body || newNotification.title);
          }
        } catch (err) {
          console.error("Failed to parse notification message", err);
        }
      };

      socket.onclose = () => {
        setIsConnected(false);
        console.log("Notification WebSocket disconnected");
        // Reconnect after 5 seconds
        setTimeout(() => connect(), 5000);
      };

      socket.onerror = (err) => {
        console.error("Notification WebSocket error", err);
      };

    } catch (err) {
      console.error("Failed to connect to notification WebSocket", err);
      setTimeout(() => connect(), 10000);
    }
  }, [preferences]);

  useEffect(() => {
    connect();
    return () => {
      socketRef.current?.close();
    };
  }, [connect]);

  return { notifications, isConnected };
}
