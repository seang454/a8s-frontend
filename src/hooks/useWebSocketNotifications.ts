import { useEffect, useRef } from "react";
import { notificationStreamEventName } from "./use-notifications";

export type WebSocketNotification = {
  type: string;
  message: string;
  data: Record<string, unknown>;
  timestamp: number;
};

export function useWebSocketNotifications(onNotification?: (notification: WebSocketNotification) => void) {
  const onNotificationRef = useRef(onNotification);

  useEffect(() => {
    onNotificationRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    const handleNotification = (event: Event) => {
      const customEvent = event as CustomEvent<WebSocketNotification>;
      if (onNotificationRef.current && customEvent.detail) {
        onNotificationRef.current(customEvent.detail);
      }
    };

    window.addEventListener(notificationStreamEventName, handleNotification as EventListener);

    return () => {
      window.removeEventListener(notificationStreamEventName, handleNotification as EventListener);
    };
  }, []);
}
