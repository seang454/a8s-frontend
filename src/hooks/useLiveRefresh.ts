"use client";

import { useEffect, useRef } from "react";
import { notificationStreamEventName } from "@/hooks/use-notifications";

interface UseLiveRefreshOptions {
  intervalMs: number;
  enabled?: boolean;
  refreshOnFocus?: boolean;
  listenToNotifications?: boolean;
}

/**
 * Standard visibility-aware + WebSocket-bridged live refresh hook for a8s-frontend:
 * - Pauses polling automatically while the browser tab is hidden
 * - Refreshes immediately when the tab regains focus/visibility
 * - Triggers an instant refresh (<200ms) whenever a real-time WebSocket notification arrives
 */
export function useLiveRefresh(
  callback: () => void | Promise<void>,
  {
    intervalMs,
    enabled = true,
    refreshOnFocus = true,
    listenToNotifications = true,
  }: UseLiveRefreshOptions,
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!enabled) return;

    const trigger = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      void callbackRef.current();
    };

    const timer =
      intervalMs > 0 ? window.setInterval(trigger, intervalMs) : null;

    const onVisible = () => {
      if (!document.hidden) void callbackRef.current();
    };

    const onFocus = () => {
      void callbackRef.current();
    };

    const onNotification = () => {
      void callbackRef.current();
    };

    if (refreshOnFocus) {
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("focus", onFocus);
    }
    if (listenToNotifications) {
      window.addEventListener(notificationStreamEventName, onNotification);
    }

    return () => {
      if (timer !== null) window.clearInterval(timer);
      if (refreshOnFocus) {
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("focus", onFocus);
      }
      if (listenToNotifications) {
        window.removeEventListener(notificationStreamEventName, onNotification);
      }
    };
  }, [intervalMs, enabled, refreshOnFocus, listenToNotifications]);
}
