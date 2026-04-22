"use client";

import { useEffect } from "react";

const keepaliveIntervalMs = 1000 * 60 * 4;

export function KeycloakSessionKeepalive() {
  useEffect(() => {
    let cancelled = false;
    let inFlight = false;

    async function refreshKeycloakSession() {
      if (cancelled || inFlight) {
        return;
      }

      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }

      inFlight = true;

      try {
        const response = await fetch("/api/auth/keycloak/keepalive", {
          method: "POST",
          cache: "no-store",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as
            | { message?: string }
            | null;
          const message =
            payload?.message?.trim() || "Keycloak session keepalive failed.";
          console.warn(`[A8S auth] ${message}`);
        }
      } catch (error) {
        const message =
          error instanceof Error && error.message.trim().length > 0
            ? error.message
            : "Keycloak session keepalive failed.";
        console.warn(`[A8S auth] ${message}`);
      } finally {
        inFlight = false;
      }
    }

    void refreshKeycloakSession();

    const intervalId = window.setInterval(() => {
      void refreshKeycloakSession();
    }, keepaliveIntervalMs);

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void refreshKeycloakSession();
      }
    }

    window.addEventListener("focus", refreshKeycloakSession);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshKeycloakSession);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return null;
}
