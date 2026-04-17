"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MascotLoadingScene } from "@/components/loading/MascotLoadingScene";
import {
  APP_TRANSITION_EVENT,
  type AppTransitionEventDetail,
  type AppTransitionKind,
} from "@/lib/app-transition-events";
import { withBrandOpacity, withThemeOpacity } from "@/styles/colors";

const transitionCopy = {
  dashboard: {
    description: "Preparing your protected workspace.",
    status: "Opening dashboard",
    duration: 760,
  },
  "sign-out": {
    description: "Clearing your local session.",
    status: "Signing out securely",
    duration: 12000,
  },
} as const;

export function AppTransitionOverlay() {
  const pathname = usePathname();
  const [activeKind, setActiveKind] = useState<AppTransitionKind | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const previousPathnameRef = useRef<string | null>(null);

  const showTransition = useCallback((kind: AppTransitionKind, duration: number = transitionCopy[kind].duration) => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }

    setActiveKind(kind);
    timeoutRef.current = window.setTimeout(() => {
      setActiveKind(null);
      timeoutRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    const handleTransition = (event: Event) => {
      const detail = (event as CustomEvent<AppTransitionEventDetail>).detail;

      if (detail?.kind === "dashboard" || detail?.kind === "sign-out") {
        showTransition(detail.kind);
      }
    };

    window.addEventListener(APP_TRANSITION_EVENT, handleTransition);

    return () => {
      window.removeEventListener(APP_TRANSITION_EVENT, handleTransition);
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [showTransition]);

  useEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = pathname;

    if (!pathname?.startsWith("/dashboard")) {
      return;
    }

    if (previousPathname !== pathname) {
      const timeoutId = window.setTimeout(() => {
        showTransition("dashboard", 640);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [pathname, showTransition]);

  if (!activeKind) {
    return null;
  }

  const copy = transitionCopy[activeKind];

  return (
    <div
      className="fixed inset-0 grid"
      role="status"
      aria-live="polite"
      style={{
        placeItems: "center",
        zIndex: 9999,
        padding: "24px",
        background:
          `radial-gradient(circle at 50% 32%, ${withBrandOpacity("primary", 0.13)} 0%, transparent 32%), ${withThemeOpacity("background", 0.92)}`,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <MascotLoadingScene
        description={copy.description}
        status={copy.status}
        title="Loading..."
        tone={activeKind}
      />
    </div>
  );
}
