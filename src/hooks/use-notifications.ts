"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { mutate } from "swr";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { revalidateProjectsCache } from "@/hooks/use-projects";
import type { NotificationPreferenceState } from "@/components/dashboard/workspace-pages/NotificationsSections";

export const notificationStreamEventName = "a8s:notification-stream";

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

const specializedToastTypes = new Set(["BACKUP_UPDATE", "WORKSPACE_RESOURCE_LIMIT"]);

export function useNotifications(preferences?: NotificationPreferenceState) {
  const [notifications, setNotifications] = useState<NotificationEvent[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const preferencesRef = useRef(preferences);
  const isUnmountingRef = useRef(false);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  const addNotification = useCallback((notification: { title: string; body: string; tone: "alert" | "success" | "info"; projectName?: string; trigger?: string; isLocal?: boolean }) => {
    const newNotification: NotificationEvent = {
      id: Math.random().toString(36).substr(2, 9),
      title: notification.title,
      body: notification.body,
      tone: notification.tone,
      when: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric' }) + " · " + (notification.trigger || "Client UI"),
      projectName: notification.projectName,
      trigger: notification.trigger || "Client UI",
    };
    
    if (notification.isLocal) {
      try {
        const stored = JSON.parse(localStorage.getItem("a8s-local-notifications") || "[]");
        localStorage.setItem("a8s-local-notifications", JSON.stringify([newNotification, ...stored].slice(0, 50)));
      } catch {}
    }

    setNotifications((prev) => {
      const exists = prev.some(n => n.id === newNotification.id);
      if (exists) return prev;
      return [newNotification, ...prev];
    });
  }, []);

  useEffect(() => {
    const originalError = toast.error;
    const originalSuccess = toast.success;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toast.error = (message: any, options?: any) => {
      if (!options?.id?.toString().startsWith("ws-")) {
        const textMessage = typeof message === "string" ? message : (message?.toString() || "An error occurred");
        addNotification({
          title: "Action Failed",
          body: textMessage,
          tone: "alert",
          trigger: "Client UI",
          isLocal: true,
        });
      }
      return originalError(message, options);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toast.success = (message: any, options?: any) => {
      if (!options?.id?.toString().startsWith("ws-")) {
        const textMessage = typeof message === "string" ? message : (message?.toString() || "Action Successful");
        addNotification({
          title: "Action Success",
          body: textMessage,
          tone: "success",
          trigger: "Client UI",
          isLocal: true,
        });
      }
      return originalSuccess(message, options);
    };

    return () => {
      toast.error = originalError;
      toast.success = originalSuccess;
    };
  }, [addNotification]);

  const connect = useCallback(async function connect() {
    try {
      const { data: session } = await authClient.getSession();
      if (!session) return;

      const isAllowedByPreferences = (type: string) => {
        const prefs = preferencesRef.current;
        if (!prefs) return true;
        switch (type) {
          case "DEPLOYMENT_FAILED":
          case "MICROSERVICE_DEPLOYMENT_FAILED":
            return prefs.buildFailures;
          case "DEPLOYMENT_READY":
          case "MICROSERVICE_DEPLOYMENT_SUCCEEDED":
            return prefs.rolloutReady;
          case "SCANNER_FINDINGS":
            return prefs.vulnerabilityFindings;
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
            .map((n: NotificationHistoryRecord) => {
              let parsedData: Record<string, unknown> = {};
              if (n.data) {
                try { parsedData = JSON.parse(n.data) as Record<string, unknown>; } catch {}
              }
              const trigger = typeof parsedData.trigger === "string" ? parsedData.trigger : undefined;
              const projectName = typeof parsedData.projectName === "string" ? parsedData.projectName : undefined;
              return {
                id: n.id,
                title: n.type?.replace(/_/g, ' ') || n.title,
                body: n.body,
                tone: n.tone as "alert" | "success" | "info",
                when: new Date(n.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric' }) + " · " + (trigger || "System"),
                projectName,
                trigger,
              };
            });
            
          // Merge with local storage notifications
          let localNotifs: NotificationEvent[] = [];
          try {
            localNotifs = JSON.parse(localStorage.getItem("a8s-local-notifications") || "[]");
          } catch {}

          const combined = [...mappedHistory, ...localNotifs].sort((a, b) => {
            const dateA = new Date(a.when.split(' · ')[0]).getTime();
            const dateB = new Date(b.when.split(' · ')[0]).getTime();
            return dateB - dateA; // descending
          });

          setNotifications(combined);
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
      const wsEndpoint = `${wsBaseUrl}/ws/notifications`;
      const wsUrl = `${wsEndpoint}?token=${token}`;
      
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        setIsConnected(true);
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const data = payload.data || {};

          window.dispatchEvent(new CustomEvent(notificationStreamEventName, {
            detail: payload,
          }));
          
          if (!isAllowedByPreferences(payload.type)) {
            return;
          }

          if (["PROJECT_STATUS_UPDATE", "DEPLOYMENT_READY", "DEPLOYMENT_FAILED"].includes(payload.type)) {
            revalidateProjectsCache();
            if (payload.type === "PROJECT_STATUS_UPDATE") {
              return; // Do not show a toast for every progress message tick
            }
          }

          if (payload.type === "PAYMENT_SUCCESS") {
            void mutate("workspaceProfile");
          }

          const newNotification: NotificationEvent = {
            id: payload.id || Math.random().toString(36).substr(2, 9),
            title: payload.title || payload.type?.replace(/_/g, ' ') || "Notification",
            body: payload.body || payload.message || "",
            tone: data.tone || (payload.tone === "WARNING" || payload.tone === "ERROR" ? "alert" : "info"),
            when: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric' }) + " · " + (data.trigger || "System"),
            projectName: data.projectName,
            trigger: data.trigger,
          };

          setNotifications((prev) => [newNotification, ...prev]);

          // Persistent sticky toast for workspace resource limit alerts
          if (payload.type === "WORKSPACE_RESOURCE_LIMIT") {
            const severity = data.severity || "warning";
            const dimension = data.dimension || "resource quota";
            const usagePercent = typeof data.usagePercent === "number" ? Math.round(data.usagePercent) : null;
            const quotaMessage = usagePercent !== null && usagePercent >= 100
              ? `⚠️ ${dimension} is full (${usagePercent}% used). You cannot deploy additional services until resources are freed or limits are increased.`
              : `⚠️ ${dimension} is ${severity === "critical" ? "critically high" : "near its limit"}${usagePercent !== null ? ` at ${usagePercent}%` : ""}. Consider freeing resources or increasing limits.`;

            if (severity === "critical") {
              toast.error(quotaMessage, { id: `quota-${dimension}`, duration: Infinity });
            } else {
              toast.warning(quotaMessage, { id: `quota-${dimension}`, duration: Infinity });
            }
            return;
          }

          if (specializedToastTypes.has(payload.type)) {
            return;
          }

          if (newNotification.tone === "alert") {
            toast.error(newNotification.body || newNotification.title, { id: `ws-${newNotification.id}` });
          } else {
            toast.success(newNotification.body || newNotification.title, { id: `ws-${newNotification.id}` });
          }
        } catch (err) {
          console.error("Failed to parse notification message", err);
        }
      };

      socket.onclose = (event) => {
        setIsConnected(false);
        if (!isUnmountingRef.current) {
          console.warn("Notification WebSocket closed", {
            endpoint: wsEndpoint,
            code: event.code,
            reason: event.reason || null,
            wasClean: event.wasClean,
          });
        }
        if (!isUnmountingRef.current) {
          setTimeout(() => connect(), 5000);
        }
      };

      socket.onerror = (err) => {
        console.error("Notification WebSocket error", {
          endpoint: wsEndpoint,
          readyState: socket.readyState,
          error: err,
        });
      };

    } catch (err) {
      console.error("Failed to connect to notification WebSocket", err);
      if (!isUnmountingRef.current) {
        setTimeout(() => connect(), 10000);
      }
    }
  }, []);

  useEffect(() => {
    isUnmountingRef.current = false;
    connect();
    return () => {
      isUnmountingRef.current = true;
      socketRef.current?.close();
    };
  }, [connect]);

  return { notifications, isConnected, addNotification };
}
