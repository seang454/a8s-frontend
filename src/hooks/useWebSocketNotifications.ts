import { useEffect, useRef } from "react";

export type WebSocketNotification = {
  type: string;
  message: string;
  data: Record<string, unknown>;
  timestamp: number;
};

export function useWebSocketNotifications(onNotification?: (notification: WebSocketNotification) => void) {
  const socketRef = useRef<WebSocket | null>(null);
  const onNotificationRef = useRef(onNotification);

  useEffect(() => {
    onNotificationRef.current = onNotification;
  }, [onNotification]);

  function log(msg: string) {
    if (process.env.NODE_ENV === "development") {
      console.log(`[WS-Notify] ${msg}`);
    }
  }

  useEffect(() => {
    let cancelled = false;

    const connect = async () => {
      if (cancelled) return;

      try {
        // 1. Fetch auth token for the WebSocket connection
        const response = await fetch("/api/notifications/ws-token");
        if (!response.ok) {
          if (response.status === 401) {
            log("User not authenticated, skipping notifications connection");
          } else {
            console.error("Failed to fetch notification token", response.status);
          }
          return;
        }

        const { token, wsBaseUrl } = await response.json();
        if (cancelled) return;

        // 2. Build the authenticated WebSocket URL
        const wsUrl = `${wsBaseUrl}/ws/notifications?token=${encodeURIComponent(token)}`;

        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;

        socket.onopen = () => {
          log("WebSocket connected to notifications");
        };

        socket.onmessage = (event) => {
          try {
            const notification = JSON.parse(event.data) as WebSocketNotification;
            if (onNotificationRef.current) {
              onNotificationRef.current(notification);
            }
          } catch (e) {
            console.error("Failed to parse WebSocket notification", e);
          }
        };

        socket.onclose = (event) => {
          if (cancelled) return;
          log(`WebSocket disconnected (code: ${event.code}). Retrying in 5s...`);
          setTimeout(connect, 5000);
        };

        socket.onerror = (error) => {
          if (cancelled) return;
          console.error("WebSocket error", error);
          socket.close();
        };
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to establish notification stream", err);
        setTimeout(connect, 5000);
      }
    };

    connect();

    return () => {
      cancelled = true;
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);
}
