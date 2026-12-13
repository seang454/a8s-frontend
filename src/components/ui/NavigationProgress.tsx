"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Ultra-lightweight GPU-composited top navigation progress bar.
 * Provides immediate visual feedback (<16ms) when clicking any internal route
 * link while Next.js streams the next segment, then glides smoothly to 100%.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);
  const trickleTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const progressRef = useRef(0);

  const clearTimers = () => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  const applyBar = (scale: number, opacity: number, durationMs: number) => {
    const el = barRef.current;
    if (!el) return;
    el.style.transition = `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease`;
    el.style.opacity = String(opacity);
    el.style.transform = `scaleX(${scale})`;
  };

  const finish = () => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    progressRef.current = 1;
    applyBar(1, 1, 160);
    settleTimerRef.current = window.setTimeout(() => {
      applyBar(1, 0, 160);
      settleTimerRef.current = window.setTimeout(() => {
        progressRef.current = 0;
        applyBar(0, 0, 0);
      }, 220);
    }, 140);
  };

  const start = () => {
    clearTimers();
    activeRef.current = true;
    progressRef.current = 0.22;
    applyBar(0.06, 1, 0);
    window.requestAnimationFrame(() => {
      if (!activeRef.current) return;
      applyBar(0.26, 1, 240);
    });

    trickleTimerRef.current = window.setInterval(() => {
      if (!activeRef.current) return;
      const remaining = 0.88 - progressRef.current;
      if (remaining <= 0.01) return;
      progressRef.current += remaining * 0.18;
      applyBar(progressRef.current, 1, 320);
    }, 260);

    safetyTimerRef.current = window.setTimeout(finish, 7000);
  };

  useEffect(() => {
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        return;
      }

      start();
    };

    const onPopState = () => start();

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      clearTimers();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[2000] h-[2.5px] origin-left"
      style={{
        opacity: 0,
        transform: "scaleX(0)",
        willChange: "transform, opacity",
        background: "var(--brand-gradient)",
        boxShadow: "0 0 10px rgb(var(--primary-rgb) / 0.55)",
      }}
    />
  );
}
