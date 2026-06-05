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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function log(...args: unknown[]) {
    if (process.env.NODE_ENV === "development") {
    }
  }

  useEffect(() => {
    let cancelled = false;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let retryCount = 0;

    const scheduleReconnect = () => {
      if (cancelled || retryTimeout) return;

      const retryDelayMs = Math.min(30000, 5000 + retryCount * 5000);
      retryCount += 1;
      log(`Notification WebSocket retrying in ${Math.round(retryDelayMs / 1000)}s`);
      retryTimeout = setTimeout(() => {
        retryTimeout = null;
        void connect();
      }, retryDelayMs);
    };

    const connect = async () => {
      if (cancelled) return;

      try {
        // 1. Fetch auth token for the WebSocket connection
        const response = await fetch("/api/notifications/ws-token");
        if (!response.ok) {
          if (response.status === 401) {
            log("User not authenticated, skipping notifications connection");
          } else {
            log(`Notification token unavailable (${response.status}); will retry`);
            scheduleReconnect();
          }
          return;
        }

        const { token, wsBaseUrl } = await response.json();
        if (cancelled) return;
        if (typeof token !== "string" || !token || typeof wsBaseUrl !== "string" || !wsBaseUrl) {
          console.warn("Notification WebSocket token response is incomplete");
          scheduleReconnect();
          return;
        }

        // 2. Build the authenticated WebSocket URL
        const wsUrl = new URL("/ws/notifications", wsBaseUrl);
        wsUrl.searchParams.set("token", token);

        const socket = new WebSocket(wsUrl.toString());
        socketRef.current = socket;

        socket.onopen = () => {
          retryCount = 0;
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
          if (socketRef.current === socket) {
            socketRef.current = null;
          }
          log(`WebSocket disconnected (code: ${event.code}).`);
          scheduleReconnect();
        };

        socket.onerror = () => {
          if (cancelled) return;
          console.warn("Notification WebSocket connection failed; reconnecting soon");
          socket.close();
        };
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to establish notification stream", err);
        scheduleReconnect();
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (retryTimeout) {
        clearTimeout(retryTimeout);
      }
      if (socketRef.current) {
        socketRef.current.close(1000, "Notification hook cleanup");
        socketRef.current = null;
      }
    };
  }, []);
}
