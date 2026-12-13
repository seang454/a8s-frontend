"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { authClient, signInWithKeycloak } from "@/lib/auth-client";

const heartbeatIntervalMs = 4 * 60 * 1000;
const disabledHeartbeatPaths = new Set([
  "/",
  "/home",
  "/about",
  "/contact",
  "/features",
  "/pricing",
  "/sign-in",
  "/sign-out",
  "/account-recovery",
]);

function buildCurrentPath() {
  if (typeof window === "undefined") {
    return "/dashboard";
  }

  const pathname = window.location.pathname || "/dashboard";
  const search = window.location.search || "";
  const hash = window.location.hash || "";
  return `${pathname}${search}${hash}`;
}

async function verifyCurrentSession() {
  const response = await fetch("/api/auth/session/heartbeat", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  return response;
}

export function SessionHeartbeat() {
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const redirectingRef = useRef(false);

  useEffect(() => {
    if (isPending || !session?.user?.id || disabledHeartbeatPaths.has(pathname)) {
      return undefined;
    }

    let active = true;

    const runHeartbeat = async () => {
      if (!active || redirectingRef.current) {
        return;
      }

      try {
        const response = await verifyCurrentSession();

        if (!active || redirectingRef.current) {
          return;
        }

        if (response.status === 401) {
          redirectingRef.current = true;
          await signInWithKeycloak(buildCurrentPath());
        }
      } catch {
        // Ignore transient heartbeat failures. Protected actions still have
        // their own re-auth handling when a real request is attempted.
      }
    };

    void runHeartbeat();

    const intervalId = window.setInterval(() => {
      void runHeartbeat();
    }, heartbeatIntervalMs);

    const handleWindowFocus = () => {
      void runHeartbeat();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void runHeartbeat();
      }
    };

    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isPending, pathname, session?.user?.id]);

  return null;
}
