import { useEffect, useRef } from "react";
import type { MonitoringOverviewRecord } from "@/types/monitoring";

export function useMonitoringWebSocket(onMessage?: (data: MonitoringOverviewRecord) => void) {
  const socketRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function log(...args: unknown[]) {
    if (process.env.NODE_ENV === "development") {
    }
  }

  useEffect(() => {
    // Disabled by default until /ws/monitoring/overview is backed by a gateway route and service.
    if (process.env.NEXT_PUBLIC_ENABLE_MONITORING_WS !== "true") {
      return;
    }

    let cancelled = false;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let retryCount = 0;

    const scheduleReconnect = () => {
      if (cancelled || retryTimeout) return;

      const retryDelayMs = Math.min(30000, 5000 + retryCount * 5000);
      retryCount += 1;
      log(`Monitoring WebSocket retrying in ${Math.round(retryDelayMs / 1000)}s`);
      retryTimeout = setTimeout(() => {
        retryTimeout = null;
        void connect();
      }, retryDelayMs);
    };

    const connect = async () => {
      if (cancelled) return;

      try {
        // We reuse the notification token endpoint since it just returns a generic WS JWT token
        const response = await fetch("/api/notifications/ws-token");
        if (!response.ok) {
          if (response.status === 401) {
            log("User not authenticated, skipping monitoring connection");
          } else {
            log(`Monitoring token unavailable (${response.status}); will retry`);
            scheduleReconnect();
          }
          return;
        }

        const { token, wsBaseUrl } = await response.json();
        if (cancelled) return;
        if (typeof token !== "string" || !token || typeof wsBaseUrl !== "string" || !wsBaseUrl) {
          console.warn("Monitoring WebSocket token response is incomplete");
          scheduleReconnect();
          return;
        }

        const wsUrl = new URL("/ws/monitoring/overview", wsBaseUrl);
        wsUrl.searchParams.set("token", token);

        const socket = new WebSocket(wsUrl.toString());
        socketRef.current = socket;

        socket.onopen = () => {
          retryCount = 0;
          log("WebSocket connected to monitoring");
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as MonitoringOverviewRecord;
            if (onMessageRef.current) {
              onMessageRef.current(data);
            }
          } catch (e) {
            console.error("Failed to parse Monitoring WebSocket data", e);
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
          console.warn("Monitoring WebSocket connection failed; reconnecting soon");
          socket.close();
        };
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to establish monitoring stream", err);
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
        socketRef.current.close(1000, "Monitoring hook cleanup");
        socketRef.current = null;
      }
    };
  }, []);
}
