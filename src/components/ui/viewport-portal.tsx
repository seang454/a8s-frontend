"use client";

import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { animate } from "motion";

type OriginPoint = {
  x: number;
  y: number;
  at: number;
};

let lastButtonOrigin: OriginPoint | null = null;
let listenerInstalled = false;

function ensureOriginListener() {
  if (listenerInstalled || typeof document === "undefined") {
    return;
  }
  listenerInstalled = true;

  document.addEventListener(
    "pointerdown",
    (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest("button, a, [role='button']");
      if (trigger) {
        const rect = trigger.getBoundingClientRect();
        lastButtonOrigin = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          at: Date.now(),
        };
      } else {
        lastButtonOrigin = {
          x: event.clientX,
          y: event.clientY,
          at: Date.now(),
        };
      }
    },
    { capture: true, passive: true },
  );
}

export function getLastButtonOrigin(maxAgeMs = 800): OriginPoint | null {
  ensureOriginListener();
  if (!lastButtonOrigin) {
    return null;
  }
  if (Date.now() - lastButtonOrigin.at > maxAgeMs) {
    return null;
  }
  return lastButtonOrigin;
}

function findModalPanel(overlay: HTMLElement): HTMLElement | null {
  const candidates = Array.from(overlay.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement,
  );
  if (candidates.length === 0) {
    return null;
  }
  const preferred = candidates.find(
    (el) =>
      el.classList.contains("a8s-glass-panel")
      || el.classList.contains("a8s-glass-card")
      || el.getAttribute("role") === "dialog",
  );
  return preferred ?? candidates[candidates.length - 1];
}

function computeOriginDelta(panel: HTMLElement, origin: OriginPoint | null) {
  const rect = panel.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const rawDx = origin ? origin.x - centerX : 0;
  const rawDy = origin ? origin.y - centerY : 28;
  return {
    dx: Math.max(-440, Math.min(440, rawDx * 0.74)),
    dy: Math.max(-340, Math.min(340, rawDy * 0.74)),
  };
}

const emptySubscribe = () => () => {};

export function ViewportPortal({ children }: { children: ReactNode }) {
  ensureOriginListener();

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!mounted || !wrapperRef.current) {
      return;
    }

    if (
      typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const overlay = wrapperRef.current.firstElementChild as HTMLElement | null;
    if (!overlay) {
      return;
    }

    const panel = findModalPanel(overlay);
    const openedFrom = getLastButtonOrigin();
    const mountedAt = Date.now();
    const controls: Array<{ stop?: () => void }> = [];

    // Open: fade backdrop + spring modal smoothly out of the clicked button
    controls.push(
      animate(
        overlay,
        { opacity: [0, 1] },
        { duration: 0.2, ease: "easeOut" },
      ),
    );

    if (panel) {
      const { dx, dy } = computeOriginDelta(panel, openedFrom);
      controls.push(
        animate(
          panel,
          {
            opacity: [0, 1],
            x: [dx, 0],
            y: [dy, 0],
            scale: [0.36, 1],
          },
          {
            type: "spring",
            stiffness: 340,
            damping: 28,
            mass: 0.82,
          },
        ),
      );
    }

    return () => {
      for (const ctrl of controls) {
        ctrl.stop?.();
      }

      // Skip ghost on immediate React StrictMode dev remounts
      if (Date.now() - mountedAt < 120 || typeof document === "undefined") {
        return;
      }

      // Close: clone inert ghost and smoothly retract back into the originating button
      const ghostOverlay = overlay.cloneNode(true) as HTMLElement;
      ghostOverlay.style.pointerEvents = "none";
      ghostOverlay.setAttribute("aria-hidden", "true");

      // Preserve current delta before appending ghost
      const exitDelta = panel ? computeOriginDelta(panel, openedFrom) : { dx: 0, dy: 24 };
      document.body.appendChild(ghostOverlay);

      const ghostPanel = findModalPanel(ghostOverlay);

      const fadeOut = animate(
        ghostOverlay,
        { opacity: [1, 0] },
        { duration: 0.24, ease: [0.4, 0, 1, 1] },
      );

      if (ghostPanel) {
        animate(
          ghostPanel,
          {
            opacity: [1, 0],
            x: [0, exitDelta.dx],
            y: [0, exitDelta.dy],
            scale: [1, 0.28],
          },
          {
            duration: 0.24,
            ease: [0.4, 0, 0.2, 1],
          },
        );
      }

      void fadeOut.finished.finally(() => {
        ghostOverlay.remove();
      });
    };
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <div ref={wrapperRef} style={{ display: "contents" }}>
      {children}
    </div>,
    document.body,
  );
}
